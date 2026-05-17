import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, Code, Link as LinkIcon, Trash2, ExternalLink, Copy, Check, Loader2, FileCode, Search } from 'lucide-react';

const API_BASE_URL = 'http://localhost:5000/api';

interface Site {
  siteId: string;
  originalName: string;
  url: string;
  uploadedAt: string;
  size: number;
  inputMode: 'file' | 'code';
  category: 'meeting' | 'report';
}

const Dashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'file' | 'code'>('file');
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [tableCopiedId, setTableCopiedId] = useState<string | null>(null);
  const [viewCategory, setViewCategory] = useState<'all' | 'meeting' | 'report'>(
    (localStorage.getItem('viewCategory') as 'all' | 'meeting' | 'report') || 'all'
  );
  const [uploadCategory, setUploadCategory] = useState<'meeting' | 'report'>(
    (localStorage.getItem('uploadCategory') as 'meeting' | 'report') || 'report'
  );
  
  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileWarning, setFileWarning] = useState<string | null>(null);
  
  // Code paste state
  const [htmlCode, setHtmlCode] = useState('');
  const [siteName, setSiteName] = useState('');
  
  // Success state after upload
  const [lastUploaded, setLastUploaded] = useState<Site | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchSites();
  }, []);

  useEffect(() => {
    localStorage.setItem('viewCategory', viewCategory);
    // When switching view to meeting/report, also update upload category for convenience
    if (viewCategory !== 'all') {
      setUploadCategory(viewCategory);
      localStorage.setItem('uploadCategory', viewCategory);
    }
  }, [viewCategory]);

  useEffect(() => {
    localStorage.setItem('uploadCategory', uploadCategory);
  }, [uploadCategory]);

  const fetchSites = async () => {
    try {
      setFetchLoading(true);
      const response = await axios.get(`${API_BASE_URL}/sites`);
      setSites(response.data);
    } catch (error) {
      showToast('Failed to fetch sites', 'error');
    } finally {
      setFetchLoading(false);
    }
  };

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (file.type !== 'text/html' && !file.name.endsWith('.html')) {
        setFileWarning('Warning: This file might not be a valid HTML file.');
      } else {
        setFileWarning(null);
      }
    }
  };

  const onFileUpload = async () => {
    if (!selectedFile) return;
    
    setLoading(true);
    const formData = new FormData();
    formData.append('category', uploadCategory);
    formData.append('file', selectedFile);

    try {
      const response = await axios.post(`${API_BASE_URL}/upload/file`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setLastUploaded(response.data);
      setSites([response.data, ...sites]);
      setSelectedFile(null);
      showToast('File uploaded successfully!', 'success');
    } catch (error: any) {
      showToast(error.response?.data?.error || 'Upload failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const onCodeSubmit = async () => {
    if (!htmlCode.trim()) return;
    
    setLoading(true);
    try {
      const response = await axios.post(`${API_BASE_URL}/upload/code`, {
        htmlCode,
        name: siteName,
        category: uploadCategory
      });
      setLastUploaded(response.data);
      setSites([response.data, ...sites]);
      setHtmlCode('');
      setSiteName('');
      showToast('Code uploaded successfully!', 'success');
    } catch (error: any) {
      showToast(error.response?.data?.error || 'Upload failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const deleteSite = async (siteId: string) => {
    try {
      await axios.delete(`${API_BASE_URL}/sites/${siteId}`);
      setSites(sites.filter(s => s.siteId !== siteId));
      showToast('Site deleted successfully', 'success');
    } catch (error) {
      showToast('Failed to delete site', 'error');
    }
  };

  const copyToClipboard = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const filteredSites = sites.filter(site => {
    const matchesSearch = site.originalName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         site.url.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = viewCategory === 'all' || site.category === viewCategory;
    return matchesSearch && matchesCategory;
  });

  const copyTableUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setTableCopiedId(id);
    setTimeout(() => setTableCopiedId(null), 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Top Section Navigation */}
      <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-gray-100 w-fit">
        <button 
          onClick={() => setViewCategory('all')}
          className={`px-6 py-2 rounded-xl font-bold transition-all ${viewCategory === 'all' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          All Sites
        </button>
        <button 
          onClick={() => setViewCategory('meeting')}
          className={`px-6 py-2 rounded-xl font-bold transition-all ${viewCategory === 'meeting' ? 'bg-orange-600 text-white shadow-lg' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          Meetings
        </button>
        <button 
          onClick={() => setViewCategory('report')}
          className={`px-6 py-2 rounded-xl font-bold transition-all ${viewCategory === 'report' ? 'bg-indigo-600 text-white shadow-lg' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          Reports
        </button>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-lg shadow-xl text-white transform transition-all flex items-center gap-2 ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.type === 'success' ? <Check size={18} /> : <span>⚠️</span>}
          {toast.message}
        </div>
      )}

      {/* Upload Section */}
      <section className="bg-white p-6 rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6 border-b border-gray-100 pb-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => { setActiveTab('file'); setLastUploaded(null); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${activeTab === 'file' ? 'bg-blue-50 text-blue-600 border-2 border-blue-200' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Upload size={18} /> Upload File
            </button>
            <button 
              onClick={() => { setActiveTab('code'); setLastUploaded(null); }}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${activeTab === 'code' ? 'bg-blue-50 text-blue-600 border-2 border-blue-200' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <Code size={18} /> Paste Code
            </button>
          </div>

          <div className="flex items-center bg-gray-100 p-1 rounded-lg">
            <button 
              onClick={() => setUploadCategory('meeting')}
              className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${uploadCategory === 'meeting' ? 'bg-white text-orange-600 shadow-sm' : 'text-gray-500'}`}
            >
              For Meeting
            </button>
            <button 
              onClick={() => setUploadCategory('report')}
              className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all ${uploadCategory === 'report' ? 'bg-white text-indigo-600 shadow-sm' : 'text-gray-500'}`}
            >
              For Report
            </button>
          </div>
        </div>

        {activeTab === 'file' ? (
          <div className="space-y-4">
            <div 
              className={`border-2 border-dashed rounded-2xl p-12 flex flex-col items-center justify-center transition-all duration-300 relative group ${
                isDragging ? 'border-blue-500 bg-blue-50/50 scale-[1.01]' : 
                selectedFile ? 'border-green-400 bg-green-50/30' : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragEnter={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={(e) => { e.preventDefault(); setIsDragging(false); }}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files[0];
                if (file) {
                  setSelectedFile(file);
                  if (file.type !== 'text/html' && !file.name.endsWith('.html')) {
                    setFileWarning('Warning: This file might not be a valid HTML file.');
                  } else {
                    setFileWarning(null);
                  }
                }
              }}
            >
              <div className={`p-4 rounded-full mb-4 transition-transform duration-300 ${isDragging ? 'bg-blue-100 scale-110' : 'bg-gray-100 group-hover:scale-105'}`}>
                <Upload className={isDragging ? 'text-blue-600' : selectedFile ? 'text-green-500' : 'text-gray-400'} size={40} />
              </div>
              <p className="text-gray-700 font-semibold text-lg">
                {selectedFile ? selectedFile.name : 'Drop your .html file here'}
              </p>
              <p className="text-gray-400 text-sm mt-2">Maximum file size: 50MB</p>
              <input 
                type="file" 
                className="hidden" 
                id="file-upload" 
                onChange={handleFileChange}
                accept=".html,text/html"
              />
              <label 
                htmlFor="file-upload"
                className="mt-4 px-6 py-2 bg-gray-900 text-white rounded-lg cursor-pointer hover:bg-black transition-colors"
              >
                Browse Files
              </label>
            </div>
            
            {fileWarning && (
              <p className="text-amber-600 text-sm flex items-center gap-2 bg-amber-50 p-2 rounded-md">
                <span>⚠️</span> {fileWarning}
              </p>
            )}

            <button 
              disabled={!selectedFile || loading}
              onClick={onFileUpload}
              className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg ${
                !selectedFile || loading 
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-blue-200 hover:-translate-y-0.5'
              }`}
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : (
                <>
                  <Check size={20} />
                  Publish Live URL
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <input 
              type="text" 
              placeholder="Site Name (optional)" 
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="relative">
              <textarea 
                placeholder="Paste your HTML code here..." 
                value={htmlCode}
                onChange={(e) => setHtmlCode(e.target.value)}
                className="w-full h-64 px-4 py-3 border border-gray-200 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              ></textarea>
              <div className="absolute bottom-3 right-3 text-xs text-gray-400 bg-white/80 px-2 py-1 rounded-md">
                {htmlCode.length} characters
              </div>
            </div>
            <button 
              disabled={!htmlCode.trim() || loading}
              onClick={onCodeSubmit}
              className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all duration-300 shadow-lg ${
                !htmlCode.trim() || loading 
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                : 'bg-purple-600 text-white hover:bg-purple-700 hover:shadow-purple-200 hover:-translate-y-0.5'
              }`}
            >
              {loading ? <Loader2 className="animate-spin" size={20} /> : (
                <>
                  <Code size={20} />
                  Generate Live URL
                </>
              )}
            </button>
          </div>
        )}

        {/* Success Modal/Section */}
        {lastUploaded && (
          <div className="mt-6 p-4 bg-green-50 border border-green-100 rounded-xl animate-in zoom-in-95 duration-300">
            <h3 className="text-green-800 font-bold mb-2 flex items-center gap-2">
              <Check size={18} className="bg-green-600 text-white rounded-full p-0.5" />
              Successfully Published!
            </h3>
            <div className="flex items-center gap-2 bg-white p-3 rounded-lg border border-green-200">
              <LinkIcon size={16} className="text-gray-400" />
              <span className="text-gray-700 font-mono text-sm flex-1 truncate">{lastUploaded.url}</span>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => copyToClipboard(lastUploaded.url)}
                  className="p-2 hover:bg-gray-100 rounded-md transition-colors text-gray-500"
                  title="Copy to clipboard"
                >
                  {copied ? <Check size={18} className="text-green-600" /> : <Copy size={18} />}
                </button>
                <a 
                  href={lastUploaded.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="p-2 hover:bg-gray-100 rounded-md transition-colors text-gray-500"
                  title="Open in new tab"
                >
                  <ExternalLink size={18} />
                </a>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Sites List Section */}
      <section className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-100 bg-gray-50/30 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-800 capitalize">
              {viewCategory === 'all' ? 'All Published Sites' : `${viewCategory}s`}
            </h2>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
              viewCategory === 'meeting' ? 'text-orange-600 bg-orange-50 border-orange-100' :
              viewCategory === 'report' ? 'text-indigo-600 bg-indigo-50 border-indigo-100' :
              'text-blue-600 bg-blue-50 border-blue-100'
            }`}>
              {filteredSites.length} total
            </span>
          </div>
          
          <div className="relative w-full sm:w-64">
            <input 
              type="text" 
              placeholder="Search sites..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
            <div className="absolute left-3 top-2.5 text-gray-400">
              <Search size={18} />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          {fetchLoading ? (
            <div className="p-12 flex flex-col items-center justify-center gap-4 text-gray-400">
              <Loader2 className="animate-spin" size={32} />
              <p>Loading your sites...</p>
            </div>
          ) : filteredSites.length === 0 ? (
            <div className="p-20 text-center flex flex-col items-center justify-center">
              <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                <FileCode className="text-gray-200" size={48} />
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">No sites published yet</h3>
              <p className="text-gray-500 max-w-xs mx-auto">
                {searchTerm ? `No results matching "${searchTerm}"` : "Upload an HTML file or paste code to see your live links here."}
              </p>
              {!searchTerm && (
                <button 
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="mt-6 text-blue-600 font-semibold hover:underline"
                >
                  Start by uploading a file
                </button>
              )}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-xs text-gray-400 uppercase tracking-wider">
                  <th className="px-6 py-4 font-semibold">Name / Source</th>
                  <th className="px-6 py-4 font-semibold">Mode</th>
                  <th className="px-6 py-4 font-semibold">Live URL</th>
                  <th className="px-6 py-4 font-semibold">Date</th>
                  <th className="px-6 py-4 font-semibold">Size</th>
                  <th className="px-6 py-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredSites.map((site) => (
                  <tr key={site.siteId} className="hover:bg-gray-50/80 transition-colors group">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                          site.category === 'meeting' ? 'bg-orange-50 text-orange-600' : 'bg-indigo-50 text-indigo-600'
                        }`}>
                          {site.category === 'meeting' ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
                          ) : (
                            <FileCode size={20} />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-800 truncate max-w-[180px]">{site.originalName}</p>
                          <p className="text-[10px] text-gray-400 font-mono uppercase tracking-widest mt-0.5">ID: {site.siteId.substring(0, 8)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider border ${
                        site.category === 'meeting' 
                        ? 'bg-orange-50 text-orange-600 border-orange-100' 
                        : 'bg-indigo-50 text-indigo-600 border-indigo-100'
                      }`}>
                        {site.category}
                      </span>
                      <span className="ml-2 text-[10px] text-gray-300">|</span>
                      <span className="ml-2 text-[10px] font-medium text-gray-400 uppercase tracking-tighter">
                        {site.inputMode}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2 group/url">
                        <a 
                          href={site.url} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm truncate max-w-[220px] transition-colors"
                        >
                          {site.url}
                        </a>
                        <button 
                          onClick={() => copyTableUrl(site.url, site.siteId)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-all opacity-0 group-hover:opacity-100 group-hover/url:opacity-100 focus:opacity-100"
                          title="Copy Link"
                        >
                          {tableCopiedId === site.siteId ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-sm text-gray-500">
                      {new Date(site.uploadedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td className="px-6 py-5 text-sm text-gray-600 font-medium">
                      {formatSize(site.size)}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a 
                          href={site.url} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        >
                          <ExternalLink size={18} />
                        </a>
                        <button 
                          onClick={() => deleteSite(site.siteId)}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete Site"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
