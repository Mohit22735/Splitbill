import { useEffect, useState } from 'react';
import { collection, query, onSnapshot, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../hooks/useAuth';
import { Blog } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Plus, X, User, Clock, ChevronRight, Share2, Globe, Lock, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { cn } from '../../lib/utils';

export function BlogList() {
  const { user, profile } = useAuth();
  const [blogs, setBlogs] = useState<Blog[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBlog, setSelectedBlog] = useState<Blog | null>(null);

  // New Blog state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const [status, setStatus] = useState<'draft' | 'public'>('draft');
  const [isCopying, setIsCopying] = useState(false);

  useEffect(() => {
    // Check for deep link
    const params = new URLSearchParams(window.location.search);
    const blogId = params.get('blog');
    
    // We listen to all readable blogs (public or owned by user)
    const q = query(collection(db, 'blogs'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedBlogs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Blog));
      setBlogs(fetchedBlogs);
      
      if (blogId) {
        const linkedBlog = fetchedBlogs.find(b => b.id === blogId);
        if (linkedBlog) {
          setSelectedBlog(linkedBlog);
        }
      }
    });
    return unsubscribe;
  }, []);

  const handleCreateBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !profile || !title.trim()) return;

    try {
      await addDoc(collection(db, 'blogs'), {
        title,
        content,
        authorId: user.uid,
        authorName: profile.displayName,
        status,
        createdAt: serverTimestamp(),
      });
      setIsModalOpen(false);
      setTitle('');
      setContent('');
      setStatus('draft');
    } catch (error) {
      console.error('Error creating blog:', error);
    }
  };

  const copyToClipboard = (blogId: string) => {
    const url = `${window.location.origin}?blog=${blogId}`;
    navigator.clipboard.writeText(url);
    setIsCopying(true);
    setTimeout(() => setIsCopying(false), 2000);
  };

  return (
    <div className="py-8 space-y-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-black text-gray-900 tracking-tighter">Travel Logs</h1>
          <p className="text-gray-500 mt-2 text-lg">Share your stories and travel tips with the community.</p>
        </div>
        {user && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-gray-900 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-gray-800 transition-all active:scale-95 shadow-xl shadow-gray-900/10"
          >
            <Plus className="w-5 h-5" />
            <span>Write Log</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {blogs.map((blog, index) => (
          <motion.article
            key={blog.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={() => setSelectedBlog(blog)}
            className="group bg-white rounded-[2.5rem] p-8 border border-gray-100 hover:border-blue-200 hover:shadow-2xl hover:shadow-blue-500/5 transition-all cursor-pointer flex flex-col h-full"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center">
                <User className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900">{blog.authorName}</p>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 text-[10px] uppercase font-black tracking-widest text-gray-400">
                    <Clock className="w-3 h-3" />
                    {blog.createdAt?.toDate ? format(blog.createdAt.toDate(), 'MMM d, yyyy') : 'Just now'}
                  </div>
                  {blog.authorId === user?.uid && (
                    <div className={cn(
                      "flex items-center gap-1 text-[8px] px-1.5 py-0.5 rounded-full font-black uppercase tracking-widest",
                      blog.status === 'public' ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-400"
                    )}>
                      {blog.status === 'public' ? <Globe className="w-2 h-2" /> : <Lock className="w-2 h-2" />}
                      {blog.status}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <h3 className="text-2xl font-black text-gray-900 mb-4 group-hover:text-blue-600 transition-colors leading-tight">
              {blog.title}
            </h3>
            
            <div className="text-gray-500 text-sm line-clamp-3 mb-8 prose prose-sm max-w-none">
              <ReactMarkdown>{blog.content}</ReactMarkdown>
            </div>

            <div className="mt-auto flex items-center gap-2 text-blue-600 font-bold text-sm">
              <span>Read Story</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </div>
          </motion.article>
        ))}
      </div>

      {/* Write Blog Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white rounded-[2.5rem] p-10 w-full max-w-3xl shadow-2xl overflow-y-auto max-h-[90vh]"
            >
              <button 
                onClick={() => setIsModalOpen(false)}
                className="absolute top-8 right-8 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-7 h-7" />
              </button>

              <h2 className="text-3xl font-black text-gray-900 mb-2">Write Travel Log</h2>
              <p className="text-gray-500 mb-10 text-lg">Markdown is supported. Share the magic of your journeys.</p>

              <form onSubmit={handleCreateBlog} className="space-y-8">
                <div>
                  <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-3">Post Title</label>
                  <input 
                    type="text" 
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="The Hidden Gems of Kyoto..."
                    className="w-full bg-gray-50 border-none rounded-3xl px-6 py-5 text-xl font-bold text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none"
                  />
                </div>
                <div>
                   <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-3">Visibility</label>
                   <div className="flex gap-4">
                      <button 
                        type="button"
                        onClick={() => setStatus('draft')}
                        className={cn(
                          "flex-1 flex items-center justify-center gap-2 p-4 rounded-[1.5rem] border-2 transition-all font-bold text-sm",
                          status === 'draft' ? "border-gray-900 bg-gray-900 text-white" : "border-gray-100 text-gray-500 hover:border-gray-200"
                        )}
                      >
                        <Lock className="w-4 h-4" />
                        Draft (Private)
                      </button>
                      <button 
                        type="button"
                        onClick={() => setStatus('public')}
                        className={cn(
                          "flex-1 flex items-center justify-center gap-2 p-4 rounded-[1.5rem] border-2 transition-all font-bold text-sm",
                          status === 'public' ? "border-blue-600 bg-blue-600 text-white" : "border-gray-100 text-gray-500 hover:border-gray-200"
                        )}
                      >
                        <Globe className="w-4 h-4" />
                        Public (Shared)
                      </button>
                   </div>
                </div>
                <div>
                  <label className="block text-sm font-black uppercase tracking-widest text-gray-400 mb-3">Content (Markdown)</label>
                  <textarea 
                    rows={12}
                    required
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="# My Journey..."
                    className="w-full bg-gray-50 border-none rounded-3xl px-6 py-5 text-gray-900 focus:ring-2 focus:ring-blue-500 transition-all outline-none resize-none font-mono text-sm"
                  />
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-8 py-5 rounded-3xl font-black text-gray-500 hover:bg-gray-100 transition-colors uppercase tracking-widest text-sm"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-blue-600 text-white px-8 py-5 rounded-3xl font-black hover:bg-blue-700 transition-all active:scale-95 shadow-xl shadow-blue-500/20 uppercase tracking-widest"
                  >
                    Publish Log
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Blog Viewer */}
      <AnimatePresence>
        {selectedBlog && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
             <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedBlog(null)}
              className="absolute inset-0 bg-gray-900/60 backdrop-blur-md"
            />
            <motion.div 
              layoutId={selectedBlog.id}
              className="relative bg-white rounded-[3rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]"
            >
              <div className="p-12 overflow-y-auto custom-scrollbar">
                <div className="flex items-center justify-between mb-8">
                  <button 
                    onClick={() => setSelectedBlog(null)}
                    className="p-3 bg-gray-100 rounded-2xl text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-2 font-bold text-xs uppercase tracking-widest"
                  >
                    <X className="w-4 h-4" />
                    Close Log
                  </button>

                  <button 
                    onClick={() => copyToClipboard(selectedBlog.id)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all",
                      isCopying ? "bg-green-600 text-white" : "bg-blue-50 text-blue-600 hover:bg-blue-100"
                    )}
                  >
                    {isCopying ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                    {isCopying ? 'Link Copied!' : 'Copy Share Link'}
                  </button>
                </div>

                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600 font-black">
                    {selectedBlog.authorName[0]}
                  </div>
                  <div>
                    <h4 className="font-black text-gray-900 text-lg">{selectedBlog.authorName}</h4>
                    <p className="text-gray-400 text-xs font-bold uppercase tracking-widest">
                       {selectedBlog.createdAt?.toDate ? format(selectedBlog.createdAt.toDate(), 'MMMM d, yyyy') : 'Recently'}
                    </p>
                  </div>
                </div>

                <h1 className="text-5xl font-black text-gray-900 tracking-tighter mb-10 leading-[1.1]">
                  {selectedBlog.title}
                </h1>

                <div className="prose prose-lg max-w-none prose-headings:font-black prose-headings:tracking-tighter prose-p:text-gray-600 prose-p:leading-relaxed">
                  <ReactMarkdown>{selectedBlog.content}</ReactMarkdown>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
