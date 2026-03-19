// src/App.tsx
import { useState, useEffect, useCallback } from 'react';
import {
  FolderOpen, FileText, Users, BarChart3, Settings, Search,
  Upload, Plus, Bell, LogOut, ChevronRight, ChevronDown,
  File, FileImage, FilePdf, Lock, Unlock, Archive, Share2,
  Download, Trash2, Eye, GitBranch, MessageSquare, Tag,
  CheckCircle, XCircle, Clock, AlertCircle, Home,
  Shield, BookOpen, Activity, HardDrive, Filter, Grid, List,
  Folder, FolderPlus, Star, MoreVertical, RefreshCw
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Document {
  id: number; name: string; description?: string; file_size: number;
  mime_type: string; extension: string; status: string; version: number;
  is_locked: boolean; is_archived: boolean; created_at: string;
  creator?: { name: string; avatar_url: string };
  folder?: { name: string };
  tags?: Array<{ id: number; name: string; color: string }>;
  file_size_formatted: string; type_icon: string;
}
interface FolderType {
  id: number; name: string; color: string; description?: string;
  documents_count?: number; children?: FolderType[];
}
interface Stats {
  documents: { total: number; draft: number; review: number; approved: number; archived: number };
  folders: number; storage: { used: number; quota: number; percent: number; formatted: string };
  workflows: { pending: number; my_tasks: number };
}

// ─── Utils ────────────────────────────────────────────────────────────────────
const formatBytes = (bytes: number) => {
  if (!bytes) return '0 B';
  const k = 1024, sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
};

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: React.ComponentType<any> }> = {
  draft:     { label: 'Brouillon',  color: '#64748b', bg: '#f1f5f9', icon: FileText },
  review:    { label: 'En révision',color: '#d97706', bg: '#fef3c7', icon: Clock },
  approved:  { label: 'Approuvé',   color: '#059669', bg: '#d1fae5', icon: CheckCircle },
  rejected:  { label: 'Rejeté',     color: '#dc2626', bg: '#fee2e2', icon: XCircle },
  published: { label: 'Publié',     color: '#2563eb', bg: '#dbeafe', icon: BookOpen },
  archived:  { label: 'Archivé',    color: '#7c3aed', bg: '#ede9fe', icon: Archive },
};

// ─── Mock Data (to be replaced with API calls) ────────────────────────────────
const MOCK_DOCUMENTS: Document[] = [
  { id: 1, name: 'Rapport Annuel 2024.pdf', description: 'Rapport financier annuel de l\'entreprise', file_size: 4200000, mime_type: 'application/pdf', extension: 'pdf', status: 'approved', version: 3, is_locked: false, is_archived: false, created_at: '2024-01-15T10:30:00Z', creator: { name: 'Jean Kouassi', avatar_url: '' }, folder: { name: 'Finances' }, tags: [{ id: 1, name: 'Finance', color: '#2E7D32' }, { id: 2, name: 'Rapport', color: '#1565C0' }], file_size_formatted: '4.01 MB', type_icon: 'pdf' },
  { id: 2, name: 'Contrat Fournisseur XYZ.docx', description: 'Contrat de service avec XYZ Corp', file_size: 890000, mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', extension: 'docx', status: 'review', version: 1, is_locked: true, is_archived: false, created_at: '2024-01-20T14:00:00Z', creator: { name: 'Marie Traoré', avatar_url: '' }, folder: { name: 'Contrats' }, tags: [{ id: 3, name: 'Contrat', color: '#C62828' }], file_size_formatted: '869 KB', type_icon: 'word' },
  { id: 3, name: 'Procédure RH-001.pdf', description: 'Procédure de recrutement interne', file_size: 1500000, mime_type: 'application/pdf', extension: 'pdf', status: 'published', version: 2, is_locked: false, is_archived: false, created_at: '2024-01-18T09:00:00Z', creator: { name: 'Jean Kouassi', avatar_url: '' }, folder: { name: 'RH' }, tags: [{ id: 4, name: 'RH', color: '#6A1B9A' }, { id: 4, name: 'Procédure', color: '#0277BD' }], file_size_formatted: '1.43 MB', type_icon: 'pdf' },
  { id: 4, name: 'Budget Prévisionnel Q1.xlsx', description: 'Budget prévisionnel du premier trimestre', file_size: 720000, mime_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', extension: 'xlsx', status: 'draft', version: 1, is_locked: false, is_archived: false, created_at: '2024-01-22T11:30:00Z', creator: { name: 'Marie Traoré', avatar_url: '' }, folder: { name: 'Finances' }, tags: [{ id: 1, name: 'Finance', color: '#2E7D32' }], file_size_formatted: '703 KB', type_icon: 'excel' },
  { id: 5, name: 'Logo Entreprise.png', description: 'Charte graphique et logo officiel', file_size: 250000, mime_type: 'image/png', extension: 'png', status: 'approved', version: 1, is_locked: false, is_archived: false, created_at: '2024-01-10T08:00:00Z', creator: { name: 'Admin', avatar_url: '' }, folder: { name: 'Communication' }, tags: [{ id: 5, name: 'Design', color: '#E65100' }], file_size_formatted: '244 KB', type_icon: 'image' },
  { id: 6, name: 'Audit Sécurité 2023.pdf', description: 'Rapport d\'audit de sécurité informatique', file_size: 6800000, mime_type: 'application/pdf', extension: 'pdf', status: 'archived', version: 4, is_locked: false, is_archived: true, created_at: '2023-12-01T10:00:00Z', creator: { name: 'Jean Kouassi', avatar_url: '' }, folder: { name: 'Sécurité' }, tags: [{ id: 6, name: 'Audit', color: '#37474F' }], file_size_formatted: '6.49 MB', type_icon: 'pdf' },
];

const MOCK_FOLDERS: FolderType[] = [
  { id: 1, name: 'Finances', color: '#2E7D32', description: 'Documents financiers', documents_count: 12 },
  { id: 2, name: 'Contrats', color: '#C62828', description: 'Contrats et accords', documents_count: 8 },
  { id: 3, name: 'RH', color: '#6A1B9A', description: 'Ressources Humaines', documents_count: 24 },
  { id: 4, name: 'Communication', color: '#E65100', description: 'Supports de communication', documents_count: 6 },
  { id: 5, name: 'Sécurité', color: '#37474F', description: 'Documents de sécurité', documents_count: 5 },
  { id: 6, name: 'Projets', color: '#0277BD', description: 'Documents de projets', documents_count: 18 },
];

const MOCK_STATS: Stats = {
  documents: { total: 73, draft: 12, review: 8, approved: 45, archived: 8 },
  folders: 6,
  storage: { used: 1342177280, quota: 10737418240, percent: 12.5, formatted: '1.25 GB' },
  workflows: { pending: 3, my_tasks: 5 },
};

const MOCK_ACTIVITY = [
  { id: 1, description: 'Document uploadé', user: 'Jean Kouassi', created_at: '2024-01-22T14:30:00Z', subject: 'Document' },
  { id: 2, description: 'Workflow approuvé', user: 'Admin', created_at: '2024-01-22T13:00:00Z', subject: 'Workflow' },
  { id: 3, description: 'Dossier créé', user: 'Marie Traoré', created_at: '2024-01-22T11:00:00Z', subject: 'Folder' },
  { id: 4, description: 'Document partagé', user: 'Jean Kouassi', created_at: '2024-01-22T09:30:00Z', subject: 'Document' },
  { id: 5, description: 'Connexion réussie', user: 'Marie Traoré', created_at: '2024-01-22T09:00:00Z', subject: 'Auth' },
];

// ─── Icon Components ──────────────────────────────────────────────────────────
const DocIcon = ({ type, size = 20 }: { type: string; size?: number }) => {
  const icons: Record<string, { bg: string; text: string; label: string }> = {
    pdf:   { bg: '#fee2e2', text: '#dc2626', label: 'PDF' },
    word:  { bg: '#dbeafe', text: '#2563eb', label: 'DOC' },
    excel: { bg: '#d1fae5', text: '#059669', label: 'XLS' },
    image: { bg: '#fef3c7', text: '#d97706', label: 'IMG' },
    text:  { bg: '#f1f5f9', text: '#64748b', label: 'TXT' },
    file:  { bg: '#ede9fe', text: '#7c3aed', label: 'FILE' },
  };
  const cfg = icons[type] || icons.file;
  return (
    <div style={{ width: size * 1.8, height: size * 2, background: cfg.bg, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <span style={{ fontSize: size * 0.4, fontWeight: 800, color: cfg.text, letterSpacing: '-0.5px' }}>{cfg.label}</span>
    </div>
  );
};

const Avatar = ({ name, url, size = 32 }: { name: string; url?: string; size?: number }) => {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['#2E7D32', '#1565C0', '#6A1B9A', '#C62828', '#E65100', '#0277BD'];
  const color = colors[name.charCodeAt(0) % colors.length];
  return url
    ? <img src={url} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }} />
    : <div style={{ width: size, height: size, borderRadius: '50%', background: color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: size * 0.35, fontWeight: 700, flexShrink: 0 }}>{initials}</div>;
};

// ─── Login Page ───────────────────────────────────────────────────────────────
const LoginPage = ({ onLogin }: { onLogin: (user: any) => void }) => {
  const [email, setEmail] = useState('admin@ged-ivoprest.ci');
  const [password, setPassword] = useState('Admin@GED2024!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setTimeout(() => {
      if (email === 'admin@ged-ivoprest.ci' && password === 'Admin@GED2024!') {
        onLogin({ id: 1, name: 'Administrateur GED', email, roles: ['admin'], avatar_url: '', storage_used: 1342177280, storage_quota: 10737418240, storage_used_percent: 12.5, formatted_storage_used: '1.25 GB', formatted_storage_quota: '10 GB' });
      } else {
        setError('Identifiants incorrects.');
        setLoading(false);
      }
    }, 800);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1B5E20 0%, #2E7D32 50%, #388E3C 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '"DM Sans", sans-serif' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 80%, rgba(255,255,255,0.05) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(0,0,0,0.1) 0%, transparent 50%)' }} />
      <div style={{ position: 'relative', width: 420, background: '#fff', borderRadius: 20, padding: 48, boxShadow: '0 32px 64px rgba(0,0,0,0.2)' }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ width: 64, height: 64, borderRadius: 16, background: 'linear-gradient(135deg, #2E7D32, #66BB6A)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <FolderOpen size={32} color="#fff" />
          </div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#1a1a1a', margin: 0 }}>GED Platform</h1>
          <p style={{ color: '#64748b', fontSize: 14, marginTop: 6 }}>Solution de Gestion Électronique de Documents</p>
          <p style={{ color: '#2E7D32', fontSize: 12, fontWeight: 600, marginTop: 4 }}>IVOPREST • Côte d'Ivoire</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Adresse email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required
              style={{ width: '100%', padding: '12px 16px', border: '2px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s' }}
              onFocus={e => e.target.style.borderColor = '#2E7D32'}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
          </div>
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Mot de passe</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
              style={{ width: '100%', padding: '12px 16px', border: '2px solid #e5e7eb', borderRadius: 10, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
              onFocus={e => e.target.style.borderColor = '#2E7D32'}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'} />
          </div>
          {error && <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#dc2626', marginBottom: 16 }}>{error}</div>}
          <button type="submit" disabled={loading}
            style={{ width: '100%', padding: '14px', background: loading ? '#a7d7a8' : 'linear-gradient(135deg, #2E7D32, #43A047)', color: '#fff', border: 'none', borderRadius: 10, fontSize: 15, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer', letterSpacing: 0.5 }}>
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>

        <div style={{ marginTop: 24, padding: 16, background: '#f0fdf4', borderRadius: 10, border: '1px solid #bbf7d0' }}>
          <p style={{ fontSize: 11, color: '#166534', fontWeight: 600, margin: '0 0 6px' }}>Comptes de démonstration</p>
          {[['Admin', 'admin@ged-ivoprest.ci', 'Admin@GED2024!'], ['Éditeur', 'editeur@ged-ivoprest.ci', 'Editor@2024!'], ['Lecteur', 'lecteur@ged-ivoprest.ci', 'Reader@2024!']].map(([role, em, pw]) => (
            <div key={role} onClick={() => { setEmail(em); setPassword(pw); }} style={{ cursor: 'pointer', padding: '4px 0', fontSize: 11, color: '#166534' }}>
              <strong>{role}:</strong> {em}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── Sidebar ──────────────────────────────────────────────────────────────────
const Sidebar = ({ currentPage, onNavigate, user }: any) => {
  const navItems = [
    { id: 'dashboard', icon: Home, label: 'Tableau de bord' },
    { id: 'documents', icon: FileText, label: 'Documents' },
    { id: 'folders', icon: Folder, label: 'Dossiers' },
    { id: 'workflows', icon: GitBranch, label: 'Workflows' },
    { id: 'audit', icon: Shield, label: 'Journal d\'audit' },
    ...(user?.roles?.includes('admin') ? [{ id: 'users', icon: Users, label: 'Utilisateurs' }] : []),
    { id: 'settings', icon: Settings, label: 'Paramètres' },
  ];

  return (
    <div style={{ width: 240, background: '#0f1f0f', display: 'flex', flexDirection: 'column', height: '100vh', flexShrink: 0 }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, #2E7D32, #66BB6A)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FolderOpen size={20} color="#fff" />
          </div>
          <div>
            <div style={{ color: '#fff', fontWeight: 800, fontSize: 15, letterSpacing: 0.5 }}>GED Platform</div>
            <div style={{ color: '#4ade80', fontSize: 10, fontWeight: 600 }}>IVOPREST</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav style={{ flex: 1, padding: '16px 12px', overflowY: 'auto' }}>
        {navItems.map(({ id, icon: Icon, label }) => {
          const active = currentPage === id;
          return (
            <button key={id} onClick={() => onNavigate(id)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', marginBottom: 2, background: active ? 'rgba(46,125,50,0.3)' : 'transparent', color: active ? '#4ade80' : 'rgba(255,255,255,0.6)', fontWeight: active ? 700 : 400, fontSize: 13, textAlign: 'left', transition: 'all 0.15s' }}
              onMouseEnter={e => !active && (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
              onMouseLeave={e => !active && (e.currentTarget.style.background = 'transparent')}>
              <Icon size={17} />
              {label}
            </button>
          );
        })}
      </nav>

      {/* User info */}
      <div style={{ padding: 16, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Avatar name={user?.name || 'U'} size={36} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#fff', fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10 }}>{user?.roles?.[0]}</div>
          </div>
        </div>
        {/* Storage bar */}
        <div style={{ marginBottom: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10 }}>Stockage</span>
            <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: 10 }}>{user?.storage_used_percent?.toFixed(1)}%</span>
          </div>
          <div style={{ height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${user?.storage_used_percent || 0}%`, background: 'linear-gradient(90deg, #2E7D32, #66BB6A)', borderRadius: 2 }} />
          </div>
          <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: 10, marginTop: 4 }}>{user?.formatted_storage_used} / {user?.formatted_storage_quota}</div>
        </div>
      </div>
    </div>
  );
};

// ─── Header ───────────────────────────────────────────────────────────────────
const Header = ({ title, subtitle, onLogout, onSearch }: any) => {
  const [search, setSearch] = useState('');
  return (
    <div style={{ height: 64, background: '#fff', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 16, flexShrink: 0 }}>
      <div>
        <h1 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: '#111' }}>{title}</h1>
        {subtitle && <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>{subtitle}</p>}
      </div>
      <div style={{ flex: 1, maxWidth: 400, marginLeft: 16 }}>
        <div style={{ position: 'relative' }}>
          <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
          <input value={search} onChange={e => { setSearch(e.target.value); onSearch?.(e.target.value); }}
            placeholder="Rechercher documents, dossiers..."
            style={{ width: '100%', padding: '8px 12px 8px 36px', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 13, outline: 'none', background: '#f8fafc', boxSizing: 'border-box' }} />
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
        <button style={{ position: 'relative', background: 'none', border: '1.5px solid #e5e7eb', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', color: '#64748b' }}>
          <Bell size={17} />
          <span style={{ position: 'absolute', top: 4, right: 4, width: 8, height: 8, background: '#ef4444', borderRadius: '50%', border: '2px solid #fff' }} />
        </button>
        <button onClick={onLogout} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', border: '1.5px solid #fee2e2', borderRadius: 8, background: 'none', cursor: 'pointer', color: '#dc2626', fontSize: 13, fontWeight: 600 }}>
          <LogOut size={15} /> Déconnexion
        </button>
      </div>
    </div>
  );
};

// ─── Dashboard Page ───────────────────────────────────────────────────────────
const DashboardPage = () => {
  const stats = MOCK_STATS;
  const activity = MOCK_ACTIVITY;

  const StatCard = ({ icon: Icon, label, value, sub, color, bg }: any) => (
    <div style={{ background: '#fff', borderRadius: 12, padding: 20, border: '1px solid #e5e7eb', display: 'flex', alignItems: 'flex-start', gap: 16 }}>
      <div style={{ width: 48, height: 48, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={22} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 28, fontWeight: 800, color: '#111', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );

  return (
    <div style={{ padding: 24, overflowY: 'auto', flex: 1 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard icon={FileText} label="Documents totaux" value={stats.documents.total} sub={`${stats.documents.review} en révision`} color="#2563eb" bg="#dbeafe" />
        <StatCard icon={CheckCircle} label="Documents approuvés" value={stats.documents.approved} sub="Documents validés" color="#059669" bg="#d1fae5" />
        <StatCard icon={Folder} label="Dossiers" value={stats.folders} sub="Dossiers actifs" color="#7c3aed" bg="#ede9fe" />
        <StatCard icon={GitBranch} label="Workflows en attente" value={stats.workflows.pending} sub={`${stats.workflows.my_tasks} mes tâches`} color="#d97706" bg="#fef3c7" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Document status */}
        <div style={{ background: '#fff', borderRadius: 12, padding: 20, border: '1px solid #e5e7eb' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>Statut des documents</h3>
          {Object.entries(stats.documents).filter(([k]) => k !== 'total').map(([status, count]) => {
            const cfg = statusConfig[status];
            if (!cfg) return null;
            const pct = Math.round((count / stats.documents.total) * 100);
            return (
              <div key={status} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: cfg.color }}>{cfg.label}</span>
                  <span style={{ fontSize: 12, color: '#64748b' }}>{count} ({pct}%)</span>
                </div>
                <div style={{ height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: cfg.color, borderRadius: 3 }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Storage */}
        <div style={{ background: '#fff', borderRadius: 12, padding: 20, border: '1px solid #e5e7eb' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>Stockage</h3>
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div style={{ position: 'relative', width: 120, height: 120, margin: '0 auto' }}>
              <svg viewBox="0 0 120 120" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="60" cy="60" r="50" fill="none" stroke="#e5e7eb" strokeWidth="12" />
                <circle cx="60" cy="60" r="50" fill="none" stroke="#2E7D32" strokeWidth="12"
                  strokeDasharray={`${2 * Math.PI * 50 * stats.storage.percent / 100} ${2 * Math.PI * 50}`} strokeLinecap="round" />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#111' }}>{stats.storage.percent}%</span>
                <span style={{ fontSize: 10, color: '#94a3b8' }}>utilisé</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 16px', background: '#f8fafc', borderRadius: 8 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#2E7D32' }}>{stats.storage.formatted}</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Utilisé</div>
            </div>
            <div style={{ width: 1, background: '#e5e7eb' }} />
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#111' }}>10 GB</div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>Quota total</div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent activity */}
      <div style={{ background: '#fff', borderRadius: 12, padding: 20, border: '1px solid #e5e7eb' }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 700 }}>Activité récente</h3>
        {activity.map((a, i) => (
          <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: i < activity.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
            <Avatar name={a.user} size={32} />
            <div style={{ flex: 1 }}>
              <span style={{ fontSize: 13, color: '#111' }}><strong>{a.user}</strong> — {a.description}</span>
              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                {new Date(a.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 4, background: '#f1f5f9', color: '#64748b' }}>{a.subject}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─── Documents Page ───────────────────────────────────────────────────────────
const DocumentsPage = () => {
  const [docs, setDocs] = useState(MOCK_DOCUMENTS);
  const [view, setView] = useState<'grid' | 'list'>('list');
  const [selected, setSelected] = useState<number[]>([]);
  const [filterStatus, setFilterStatus] = useState('all');
  const [showUpload, setShowUpload] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = docs.filter(d => {
    if (filterStatus !== 'all' && d.status !== filterStatus) return false;
    if (searchTerm && !d.name.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  const StatusBadge = ({ status }: { status: string }) => {
    const cfg = statusConfig[status] || statusConfig.draft;
    return <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4, background: cfg.bg, color: cfg.color }}>{cfg.label}</span>;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      {/* Toolbar */}
      <div style={{ padding: '16px 24px', background: '#fff', borderBottom: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {['all', 'draft', 'review', 'approved', 'published', 'archived'].map(s => (
            <button key={s} onClick={() => setFilterStatus(s)}
              style={{ padding: '5px 12px', borderRadius: 6, border: '1.5px solid', borderColor: filterStatus === s ? '#2E7D32' : '#e5e7eb', background: filterStatus === s ? '#f0fdf4' : '#fff', color: filterStatus === s ? '#166534' : '#64748b', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>
              {s === 'all' ? 'Tous' : statusConfig[s]?.label || s}
            </button>
          ))}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ position: 'relative', maxWidth: 300 }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Filtrer les documents..."
              style={{ width: '100%', padding: '7px 10px 7px 30px', border: '1.5px solid #e5e7eb', borderRadius: 7, fontSize: 12, outline: 'none', boxSizing: 'border-box' }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={() => setView('list')} style={{ padding: '6px 10px', border: '1.5px solid', borderColor: view === 'list' ? '#2E7D32' : '#e5e7eb', borderRadius: 7, background: view === 'list' ? '#f0fdf4' : '#fff', cursor: 'pointer', color: view === 'list' ? '#2E7D32' : '#64748b' }}><List size={15} /></button>
          <button onClick={() => setView('grid')} style={{ padding: '6px 10px', border: '1.5px solid', borderColor: view === 'grid' ? '#2E7D32' : '#e5e7eb', borderRadius: 7, background: view === 'grid' ? '#f0fdf4' : '#fff', cursor: 'pointer', color: view === 'grid' ? '#2E7D32' : '#64748b' }}><Grid size={15} /></button>
        </div>
        <button onClick={() => setShowUpload(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Upload size={15} /> Importer
        </button>
        <button style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', background: '#f8fafc', color: '#374151', border: '1.5px solid #e5e7eb', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={15} /> Nouveau
        </button>
      </div>

      {/* Document list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
        <div style={{ marginBottom: 12, color: '#64748b', fontSize: 12 }}>{filtered.length} document(s)</div>

        {view === 'list' ? (
          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
                  {['Nom', 'Statut', 'Taille', 'Version', 'Auteur', 'Date', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#64748b', letterSpacing: 0.5, textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc, i) => (
                  <tr key={doc.id} style={{ borderBottom: '1px solid #f1f5f9', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <DocIcon type={doc.type_icon} size={16} />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#111', display: 'flex', alignItems: 'center', gap: 6 }}>
                            {doc.name}
                            {doc.is_locked && <Lock size={12} color="#d97706" />}
                          </div>
                          <div style={{ fontSize: 11, color: '#94a3b8' }}>{doc.folder?.name}</div>
                          <div style={{ display: 'flex', gap: 4, marginTop: 2 }}>
                            {doc.tags?.slice(0, 2).map(t => (
                              <span key={t.id} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 3, background: t.color + '20', color: t.color, fontWeight: 600 }}>{t.name}</span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}><StatusBadge status={doc.status} /></td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#64748b' }}>{doc.file_size_formatted}</td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: '#64748b' }}>v{doc.version}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Avatar name={doc.creator?.name || 'U'} size={24} />
                        <span style={{ fontSize: 12, color: '#374151' }}>{doc.creator?.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 11, color: '#94a3b8' }}>
                      {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button title="Aperçu" style={{ padding: '5px', border: '1px solid #e5e7eb', borderRadius: 6, background: 'none', cursor: 'pointer', color: '#64748b' }}><Eye size={13} /></button>
                        <button title="Télécharger" style={{ padding: '5px', border: '1px solid #e5e7eb', borderRadius: 6, background: 'none', cursor: 'pointer', color: '#64748b' }}><Download size={13} /></button>
                        <button title="Partager" style={{ padding: '5px', border: '1px solid #e5e7eb', borderRadius: 6, background: 'none', cursor: 'pointer', color: '#64748b' }}><Share2 size={13} /></button>
                        <button title="Supprimer" style={{ padding: '5px', border: '1px solid #fee2e2', borderRadius: 6, background: 'none', cursor: 'pointer', color: '#dc2626' }}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {filtered.map(doc => (
              <div key={doc.id} style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 16, cursor: 'pointer', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'; e.currentTarget.style.borderColor = '#2E7D32'; }}
                onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = '#e5e7eb'; }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
                  <DocIcon type={doc.type_icon} size={24} />
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#111', textAlign: 'center', marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.name}</div>
                <div style={{ textAlign: 'center', marginBottom: 8 }}><StatusBadge status={doc.status} /></div>
                <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center' }}>{doc.file_size_formatted} • v{doc.version}</div>
                {doc.is_locked && <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4, color: '#d97706', fontSize: 10 }}><Lock size={10} /> Verrouillé</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}
          onClick={e => e.target === e.currentTarget && setShowUpload(false)}>
          <div style={{ background: '#fff', borderRadius: 16, padding: 32, width: 480, maxWidth: '90vw' }}>
            <h2 style={{ margin: '0 0 24px', fontSize: 18, fontWeight: 700 }}>Importer un document</h2>
            <div style={{ border: '2px dashed #d1fae5', borderRadius: 12, padding: 40, textAlign: 'center', background: '#f0fdf4', marginBottom: 20, cursor: 'pointer' }}>
              <Upload size={32} color="#2E7D32" style={{ marginBottom: 12 }} />
              <p style={{ color: '#166534', fontWeight: 600, margin: '0 0 4px' }}>Glissez-déposez vos fichiers ici</p>
              <p style={{ color: '#4ade80', fontSize: 12, margin: 0 }}>ou cliquez pour parcourir • Max 50 MB</p>
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowUpload(false)} style={{ padding: '10px 20px', border: '1.5px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', fontWeight: 600 }}>Annuler</button>
              <button onClick={() => setShowUpload(false)} style={{ padding: '10px 20px', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>Importer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─── Folders Page ─────────────────────────────────────────────────────────────
const FoldersPage = () => {
  const [folders, setFolders] = useState(MOCK_FOLDERS);
  const [selectedFolder, setSelectedFolder] = useState<FolderType | null>(null);

  return (
    <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
      {/* Folder tree */}
      <div style={{ width: 280, background: '#fff', borderRight: '1px solid #e5e7eb', padding: 20, overflowY: 'auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Mes dossiers</h3>
          <button style={{ padding: '5px', border: '1.5px solid #e5e7eb', borderRadius: 6, background: 'none', cursor: 'pointer', color: '#2E7D32' }}><FolderPlus size={14} /></button>
        </div>
        <div style={{ padding: '8px 10px', borderRadius: 8, background: '#f0fdf4', marginBottom: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Home size={14} color="#2E7D32" />
          <span style={{ fontSize: 13, fontWeight: 600, color: '#166534' }}>Racine</span>
        </div>
        {folders.map(f => (
          <div key={f.id} onClick={() => setSelectedFolder(f)}
            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 10px', borderRadius: 8, marginBottom: 2, cursor: 'pointer', background: selectedFolder?.id === f.id ? '#f0fdf4' : 'transparent', border: `1.5px solid ${selectedFolder?.id === f.id ? '#bbf7d0' : 'transparent'}` }}>
            <div style={{ width: 28, height: 28, borderRadius: 6, background: f.color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Folder size={14} color={f.color} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</div>
              <div style={{ fontSize: 10, color: '#94a3b8' }}>{f.documents_count} doc(s)</div>
            </div>
          </div>
        ))}
      </div>

      {/* Folder content */}
      <div style={{ flex: 1, padding: 24, overflowY: 'auto' }}>
        {selectedFolder ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: selectedFolder.color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Folder size={24} color={selectedFolder.color} />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{selectedFolder.name}</h2>
                <p style={{ margin: 0, color: '#64748b', fontSize: 13 }}>{selectedFolder.description}</p>
              </div>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                <button style={{ padding: '8px 16px', border: '1.5px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>Modifier</button>
                <button style={{ padding: '8px 16px', border: '1.5px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}><Share2 size={13} /></button>
              </div>
            </div>
            {/* Documents in folder */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              {MOCK_DOCUMENTS.filter(d => d.folder?.name === selectedFolder.name).map(doc => (
                <div key={doc.id} style={{ background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb', padding: 14 }}>
                  <DocIcon type={doc.type_icon} size={18} />
                  <div style={{ marginTop: 10, fontSize: 12, fontWeight: 600, color: '#111' }}>{doc.name}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 4 }}>{doc.file_size_formatted}</div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94a3b8' }}>
            <Folder size={56} color="#d1d5db" style={{ marginBottom: 16 }} />
            <p style={{ fontSize: 15, fontWeight: 600 }}>Sélectionnez un dossier</p>
            <p style={{ fontSize: 13 }}>Choisissez un dossier dans la liste de gauche</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ─── Workflows Page ───────────────────────────────────────────────────────────
const WorkflowsPage = () => {
  const workflows = [
    { id: 1, document: { name: 'Contrat Fournisseur XYZ.docx' }, type: 'approval', status: 'in_review', requester: 'Marie Traoré', current_step: 1, total_steps: 3, due_date: '2024-02-01', created_at: '2024-01-20T14:00:00Z' },
    { id: 2, document: { name: 'Rapport Annuel 2024.pdf' }, type: 'validation', status: 'approved', requester: 'Jean Kouassi', current_step: 3, total_steps: 3, due_date: '2024-01-25', created_at: '2024-01-15T10:30:00Z' },
    { id: 3, document: { name: 'Procédure RH-001.pdf' }, type: 'review', status: 'pending', requester: 'Jean Kouassi', current_step: 0, total_steps: 2, due_date: '2024-02-05', created_at: '2024-01-18T09:00:00Z' },
  ];

  const wfStatusConfig: Record<string, any> = {
    pending: { label: 'En attente', color: '#64748b', bg: '#f1f5f9' },
    in_review: { label: 'En révision', color: '#d97706', bg: '#fef3c7' },
    approved: { label: 'Approuvé', color: '#059669', bg: '#d1fae5' },
    rejected: { label: 'Rejeté', color: '#dc2626', bg: '#fee2e2' },
    cancelled: { label: 'Annulé', color: '#6b7280', bg: '#f9fafb' },
  };

  const typeLabels: Record<string, string> = { approval: 'Approbation', validation: 'Validation', review: 'Révision', publication: 'Publication' };

  return (
    <div style={{ padding: 24, flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Workflows</h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: 13 }}>Suivi des circuits de validation</p>
        </div>
        <button style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={15} /> Nouveau workflow
        </button>
      </div>

      {/* Pending approvals banner */}
      <div style={{ background: 'linear-gradient(135deg, #fef3c7, #fde68a)', border: '1px solid #fbbf24', borderRadius: 12, padding: '16px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
        <Clock size={20} color="#d97706" />
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#92400e' }}>3 approbations en attente</div>
          <div style={{ fontSize: 12, color: '#b45309' }}>Vous avez des documents à valider</div>
        </div>
        <button style={{ marginLeft: 'auto', padding: '7px 14px', background: '#d97706', color: '#fff', border: 'none', borderRadius: 7, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}>Voir tout</button>
      </div>

      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
              {['Document', 'Type', 'Demandeur', 'Progression', 'Statut', 'Échéance', 'Actions'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {workflows.map((wf, i) => {
              const scfg = wfStatusConfig[wf.status] || wfStatusConfig.pending;
              const pct = wf.total_steps > 0 ? Math.round((wf.current_step / wf.total_steps) * 100) : 0;
              return (
                <tr key={wf.id} style={{ borderBottom: '1px solid #f1f5f9', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <FileText size={16} color="#64748b" />
                      <span style={{ fontSize: 13, fontWeight: 600, color: '#111' }}>{wf.document.name}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: 12, padding: '3px 8px', borderRadius: 4, background: '#dbeafe', color: '#1e40af', fontWeight: 600 }}>{typeLabels[wf.type]}</span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Avatar name={wf.requester} size={24} />
                      <span style={{ fontSize: 12, color: '#374151' }}>{wf.requester}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', width: 140 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ flex: 1, height: 6, background: '#f1f5f9', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: pct === 100 ? '#059669' : '#2E7D32', borderRadius: 3 }} />
                      </div>
                      <span style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>{wf.current_step}/{wf.total_steps}</span>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4, background: scfg.bg, color: scfg.color }}>{scfg.label}</span>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 12, color: '#64748b' }}>
                    {new Date(wf.due_date).toLocaleDateString('fr-FR')}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button style={{ padding: '5px 10px', border: '1.5px solid #d1fae5', borderRadius: 6, background: '#f0fdf4', color: '#059669', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Approuver</button>
                      <button style={{ padding: '5px 10px', border: '1.5px solid #fee2e2', borderRadius: 6, background: '#fff5f5', color: '#dc2626', fontSize: 11, fontWeight: 600, cursor: 'pointer' }}>Rejeter</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Audit Page ───────────────────────────────────────────────────────────────
const AuditPage = () => {
  const logs = [...MOCK_ACTIVITY, ...MOCK_ACTIVITY.map((a, i) => ({ ...a, id: a.id + 10, description: ['Document supprimé', 'Dossier partagé', 'Workflow rejeté', 'Utilisateur créé', 'Mot de passe changé'][i], created_at: '2024-01-21T' + String(10 + i).padStart(2, '0') + ':00:00Z' }))];

  return (
    <div style={{ padding: 24, flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Journal d'audit</h2>
          <p style={{ margin: 0, color: '#64748b', fontSize: 13 }}>Historique complet de toutes les actions</p>
        </div>
        <button style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', border: '1.5px solid #e5e7eb', borderRadius: 8, background: '#fff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
          <Download size={14} /> Exporter CSV
        </button>
      </div>
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
              {['Date / Heure', 'Utilisateur', 'Action', 'Module'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {logs.map((log, i) => (
              <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                <td style={{ padding: '12px 16px', fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                  {new Date(log.created_at).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Avatar name={log.user} size={28} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#111' }}>{log.user}</span>
                  </div>
                </td>
                <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>{log.description}</td>
                <td style={{ padding: '12px 16px' }}>
                  <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: '#f1f5f9', color: '#64748b', fontWeight: 600 }}>{log.subject}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Users Page ───────────────────────────────────────────────────────────────
const UsersPage = () => {
  const users = [
    { id: 1, name: 'Administrateur GED', email: 'admin@ged-ivoprest.ci', role: 'admin', department: 'Direction Informatique', is_active: true, last_login: '2024-01-22T14:30:00Z', storage_used: 1342177280, storage_quota: 10737418240 },
    { id: 2, name: 'Jean Kouassi', email: 'editeur@ged-ivoprest.ci', role: 'editor', department: 'Ressources Humaines', is_active: true, last_login: '2024-01-22T09:00:00Z', storage_used: 524288000, storage_quota: 1073741824 },
    { id: 3, name: 'Marie Traoré', email: 'lecteur@ged-ivoprest.ci', role: 'reader', department: 'Comptabilité', is_active: true, last_login: '2024-01-21T17:00:00Z', storage_used: 104857600, storage_quota: 536870912 },
  ];

  const roleColors: Record<string, any> = {
    admin: { color: '#7c3aed', bg: '#ede9fe', label: 'Administrateur' },
    editor: { color: '#059669', bg: '#d1fae5', label: 'Éditeur' },
    reader: { color: '#2563eb', bg: '#dbeafe', label: 'Lecteur' },
  };

  return (
    <div style={{ padding: 24, flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div><h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Gestion des utilisateurs</h2></div>
        <button style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
          <Plus size={15} /> Nouvel utilisateur
        </button>
      </div>
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
              {['Utilisateur', 'Rôle', 'Service', 'Stockage', 'Dernière connexion', 'Statut', 'Actions'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u, i) => {
              const rc = roleColors[u.role];
              const storePct = Math.round((u.storage_used / u.storage_quota) * 100);
              return (
                <tr key={u.id} style={{ borderBottom: '1px solid #f1f5f9', background: i % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <Avatar name={u.name} size={36} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600, color: '#111' }}>{u.name}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 4, background: rc.bg, color: rc.color }}>{rc.label}</span>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 12, color: '#374151' }}>{u.department}</td>
                  <td style={{ padding: '14px 16px', width: 120 }}>
                    <div style={{ fontSize: 10, color: '#64748b', marginBottom: 3 }}>{formatBytes(u.storage_used)} / {formatBytes(u.storage_quota)}</div>
                    <div style={{ height: 4, background: '#f1f5f9', borderRadius: 2, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${storePct}%`, background: storePct > 80 ? '#dc2626' : '#2E7D32', borderRadius: 2 }} />
                    </div>
                  </td>
                  <td style={{ padding: '14px 16px', fontSize: 11, color: '#94a3b8' }}>
                    {new Date(u.last_login).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: u.is_active ? '#d1fae5' : '#fee2e2', color: u.is_active ? '#059669' : '#dc2626' }}>
                      {u.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button style={{ padding: '5px 10px', border: '1.5px solid #e5e7eb', borderRadius: 6, background: '#fff', fontSize: 11, cursor: 'pointer' }}>Modifier</button>
                      <button style={{ padding: '5px', border: '1.5px solid #fee2e2', borderRadius: 6, background: '#fff', cursor: 'pointer', color: '#dc2626' }}><Trash2 size={12} /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// ─── Settings Page ────────────────────────────────────────────────────────────
const SettingsPage = () => (
  <div style={{ padding: 24, flex: 1, overflowY: 'auto', maxWidth: 700 }}>
    <h2 style={{ margin: '0 0 24px', fontSize: 20, fontWeight: 800 }}>Paramètres</h2>
    {[
      { label: 'Profil utilisateur', desc: 'Modifiez vos informations personnelles et votre avatar', icon: Users },
      { label: 'Sécurité & Mot de passe', desc: 'Changez votre mot de passe et activez la 2FA', icon: Shield },
      { label: 'Notifications', desc: 'Configurez vos préférences de notification par e-mail', icon: Bell },
      { label: 'Stockage', desc: 'Gérez votre espace de stockage et vos quotas', icon: HardDrive },
      { label: 'Rôles & Permissions', desc: 'Configurez les rôles et droits d\'accès', icon: Settings },
    ].map(({ label, desc, icon: Icon }) => (
      <div key={label} style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: '16px 20px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 16, cursor: 'pointer' }}
        onMouseEnter={e => e.currentTarget.style.borderColor = '#2E7D32'}
        onMouseLeave={e => e.currentTarget.style.borderColor = '#e5e7eb'}>
        <div style={{ width: 42, height: 42, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={18} color="#2E7D32" />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: '#111' }}>{label}</div>
          <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{desc}</div>
        </div>
        <ChevronRight size={16} color="#94a3b8" />
      </div>
    ))}
  </div>
);

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState('dashboard');

  const pageConfig: Record<string, { title: string; subtitle: string; component: React.ComponentType }> = {
    dashboard: { title: 'Tableau de bord', subtitle: 'Vue d\'ensemble de votre GED', component: DashboardPage },
    documents: { title: 'Documents', subtitle: 'Gérez tous vos documents', component: DocumentsPage },
    folders: { title: 'Dossiers', subtitle: 'Organisez vos documents en dossiers', component: FoldersPage },
    workflows: { title: 'Workflows', subtitle: 'Circuits de validation et d\'approbation', component: WorkflowsPage },
    audit: { title: 'Journal d\'audit', subtitle: 'Traçabilité complète des actions', component: AuditPage },
    users: { title: 'Utilisateurs', subtitle: 'Gestion des utilisateurs et des accès', component: UsersPage },
    settings: { title: 'Paramètres', subtitle: 'Configuration de l\'application', component: SettingsPage },
  };

  if (!user) return <LoginPage onLogin={setUser} />;

  const current = pageConfig[currentPage] || pageConfig.dashboard;
  const PageComponent = current.component;

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: '"DM Sans", "Inter", sans-serif', background: '#f8fafc', overflow: 'hidden' }}>
      <Sidebar currentPage={currentPage} onNavigate={setCurrentPage} user={user} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header title={current.title} subtitle={current.subtitle} onLogout={() => setUser(null)} />
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <PageComponent />
        </div>
      </div>
    </div>
  );
}
