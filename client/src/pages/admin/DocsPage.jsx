import React, { useState, useEffect, useCallback } from 'react';
import api from '../../utils/api';
import toast from 'react-hot-toast';

const DEPT_LABELS = {
  general:  'General',
  health:   'Private Health',
  motor_2w: 'Motorcycle',
  motor_4w: 'Car',
  gcv:      'Truck & Commercial',
  pa:       'Personal Accident',
  life:     'Life',
  term:     'Income',
  other:    'SME / Other',
};

const DEPT_COLORS = {
  general:  'bg-gray-100 text-gray-700',
  health:   'bg-green-100 text-green-700',
  motor_2w: 'bg-blue-100 text-blue-700',
  motor_4w: 'bg-indigo-100 text-indigo-700',
  gcv:      'bg-yellow-100 text-yellow-700',
  pa:       'bg-orange-100 text-orange-700',
  life:     'bg-pink-100 text-pink-700',
  term:     'bg-purple-100 text-purple-700',
  other:    'bg-teal-100 text-teal-700',
};

const DEPT_ICON = {
  general: '📁', health: '🏥', motor_2w: '🏍️', motor_4w: '🚗',
  gcv: '🚛', pa: '🛡️', life: '💚', term: '📋', other: '🏢',
};

function isPdf(url) {
  return url && url.toLowerCase().includes('.pdf');
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-AU', { day: '2-digit', month: 'short', year: 'numeric' });
}

function FileIcon({ url }) {
  if (isPdf(url)) {
    return (
      <div className="w-9 h-9 bg-red-100 rounded-lg flex items-center justify-center flex-shrink-0">
        <span className="text-red-600 text-xs font-bold">PDF</span>
      </div>
    );
  }
  return (
    <div className="w-9 h-9 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
      <span className="text-blue-600 text-xs font-bold">IMG</span>
    </div>
  );
}

export default function DocsPage() {
  const [docs, setDocs]           = useState([]);
  const [total, setTotal]         = useState(0);
  const [deptCounts, setDeptCounts] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [page, setPage]           = useState(1);
  const [deleting, setDeleting]   = useState(null);

  const limit = 50;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit });
      if (search)     params.set('search', search);
      if (deptFilter) params.set('dept', deptFilter);
      const res = await api.get(`/groups/docs?${params}`);
      setDocs(res.data.data || []);
      setTotal(res.data.total || 0);
      setDeptCounts(res.data.deptCounts || []);
    } catch (e) {
      toast.error('Failed to load documents');
    } finally {
      setLoading(false);
    }
  }, [page, search, deptFilter]);

  useEffect(() => { load(); }, [load]);

  // debounce search
  useEffect(() => {
    setPage(1);
  }, [search, deptFilter]);

  const handleDelete = async (doc) => {
    if (!window.confirm(`Delete "${doc.name}"?`)) return;
    setDeleting(doc._id);
    try {
      await api.delete(`/groups/${doc.groupCode}/documents/${doc._id}`);
      toast.success('Document deleted');
      load();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(null);
    }
  };

  const totalCount = deptCounts.reduce((s, d) => s + d.count, 0);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <h1 className="text-xl font-heading font-bold text-brand-800">Documents</h1>
          <p className="text-sm text-gray-500 mt-0.5">{totalCount} files across all groups</p>
        </div>
      </div>

      {/* Dept chips */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setDeptFilter('')}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
            deptFilter === '' ? 'bg-brand-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          All <span className="ml-1 opacity-70">{totalCount}</span>
        </button>
        {deptCounts.map(d => (
          <button
            key={d._id}
            onClick={() => setDeptFilter(d._id)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              deptFilter === d._id ? 'bg-brand-700 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {DEPT_ICON[d._id]} {DEPT_LABELS[d._id] || d._id}{' '}
            <span className="ml-1 opacity-70">{d.count}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
        <input
          type="text"
          placeholder="Search by group code or file name…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="w-8 h-8 border-4 border-brand-700 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : docs.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-2">📂</div>
          <p>No documents found</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 font-semibold text-gray-600 w-10"></th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-600">File Name</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600">Group</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600">Department</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 hidden md:table-cell">Uploaded By</th>
                  <th className="text-left px-3 py-3 font-semibold text-gray-600 hidden md:table-cell">Date</th>
                  <th className="px-3 py-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {docs.map(doc => (
                  <tr key={doc._id} className="hover:bg-gray-50 transition-colors group">
                    <td className="px-4 py-3">
                      <FileIcon url={doc.url} />
                    </td>
                    <td className="px-4 py-3">
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-brand-700 hover:underline"
                      >
                        {doc.name}
                      </a>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-mono text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded font-semibold">
                        {doc.groupCode}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${DEPT_COLORS[doc.dept] || 'bg-gray-100 text-gray-600'}`}>
                        {DEPT_ICON[doc.dept]} {DEPT_LABELS[doc.dept] || doc.dept}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-gray-500 hidden md:table-cell">
                      {doc.uploadedBy?.name || '—'}
                    </td>
                    <td className="px-3 py-3 text-gray-500 hidden md:table-cell">
                      {formatDate(doc.createdAt)}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        onClick={() => handleDelete(doc)}
                        disabled={deleting === doc._id}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        {deleting === doc._id ? '…' : '🗑️'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {total > limit && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-sm text-gray-500">
                Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page * limit >= total}
                  className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
