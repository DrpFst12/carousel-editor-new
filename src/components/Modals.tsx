import React, {useEffect, useRef, useState} from 'react';
import type {User} from 'firebase/auth';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  FileJson,
  Film,
  FolderOpen,
  Grid,
  LogOut,
  Package,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {BrandKit, CarouselProject} from '../types/scene';
import {
  EXPORT_QUALITY_CONFIG,
  exportCarouselOverviewPNG,
  exportProjectJSON,
  exportSingleSlidePNG,
  exportSlideAnimatedGif,
  exportSlidesAsZip,
  exportToGoogleDrive,
  ExportQuality,
  ExportVerificationResult,
  GoogleDriveExportMode,
  importProjectJSON,
} from '../engine/exportEngine';
import {slideHasAnyGif} from '../engine/gifEngine';
import {
  getCachedDriveToken,
  getCurrentGoogleUser,
  initGoogleDriveAuth,
  signInGoogleDrive,
  signOutGoogleDrive,
} from '../engine/googleDriveClient';

interface ExportModalProps {
  project: CarouselProject;
  activeSlideIndex: number;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  project,
  activeSlideIndex,
  onClose,
}) => {
  const [quality, setQuality] = useState<ExportQuality>('high');
  const [selectedIndices, setSelectedIndices] = useState<number[]>(
    project.slides.map((_, i) => i),
  );
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<{done: number; total: number; label?: string} | null>(null);
  const [result, setResult] = useState<ExportVerificationResult | null>(null);

  const [driveUser, setDriveUser] = useState<User | null>(() => getCurrentGoogleUser());
  const [driveToken, setDriveToken] = useState<string | null>(() => getCachedDriveToken());
  const [needsAuth, setNeedsAuth] = useState<boolean>(() => !getCachedDriveToken());
  const [isSigningInDrive, setIsSigningInDrive] = useState(false);
  const [driveStatus, setDriveStatus] = useState<string | null>(null);

  const activeSlide = project.slides[activeSlideIndex];
  const activeSlideHasGif = activeSlide ? slideHasAnyGif(activeSlide) : false;

  useEffect(() => {
    const unsub = initGoogleDriveAuth(
      (user, token) => {
        setDriveUser(user);
        setDriveToken(token);
        setNeedsAuth(false);
      },
      (user) => {
        setDriveUser(user);
        setDriveToken(getCachedDriveToken());
        setNeedsAuth(!getCachedDriveToken());
      },
    );
    return unsub;
  }, []);

  const handleGoogleSignIn = async () => {
    setIsSigningInDrive(true);
    setDriveStatus(null);
    try {
      const {user, accessToken} = await signInGoogleDrive();
      setDriveUser(user);
      setDriveToken(accessToken);
      setNeedsAuth(false);
    } catch (err) {
      setDriveStatus(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setIsSigningInDrive(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutGoogleDrive();
    setDriveUser(null);
    setDriveToken(null);
    setNeedsAuth(true);
    setDriveStatus(null);
  };

  const toggleIndex = (idx: number) => {
    setSelectedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b),
    );
  };

  const runExport = async (action: () => Promise<ExportVerificationResult>) => {
    setIsExporting(true);
    setResult(null);
    setProgress(null);
    try {
      const res = await action();
      setResult(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Export failed unexpectedly.';
      if (msg.toLowerCase().includes('session expired')) {
        setDriveToken(null);
        setNeedsAuth(true);
      }
      setResult({
        success: false,
        fileCount: 0,
        filenames: [],
        width: 0,
        height: 0,
        byteSize: 0,
        error: msg,
      });
    } finally {
      setIsExporting(false);
      setProgress(null);
    }
  };

  const runDriveExport = async (mode: GoogleDriveExportMode) => {
    let token = driveToken || getCachedDriveToken();
    if (!token) {
      setNeedsAuth(true);
      setDriveStatus('Sign in with Google below to export to Google Drive.');
      return;
    }
    await runExport(() =>
      exportToGoogleDrive({
        accessToken: token!,
        project,
        mode,
        activeSlideIndex,
        selectedIndices,
        quality,
        onProgress: (done, total) =>
          setProgress({
            done,
            total,
            label:
              mode === 'slide-gif'
                ? 'Encoding animated GIF frames for Google Drive...'
                : 'Rendering & uploading package to Google Drive...',
          }),
      }),
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#FAF9F6] border border-[#141414] shadow-2xl flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-[#DCD9D0] flex items-center justify-between">
          <div>
            <h2 className="font-studio-display font-bold text-base">Export 4:5 Carousel Package</h2>
            <p className="text-[11px] text-[#66635B]">
              Deterministic pixel-matched PNG rendering · Zero editor guides or overlays
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-[#EAE8E1]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Quality Presets */}
          <div className="space-y-2">
            <div className="font-semibold text-[11px] uppercase tracking-wider text-[#4A4842]">
              Output Resolution (4:5 Portrait)
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['standard', 'high', 'ultra'] as ExportQuality[]).map((qKey) => {
                const cfg = EXPORT_QUALITY_CONFIG[qKey];
                const active = quality === qKey;
                return (
                  <button
                    key={qKey}
                    type="button"
                    onClick={() => setQuality(qKey)}
                    className={`p-3 border text-left transition-colors ${
                      active
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white border-[#DCD9D0] hover:border-[#141414]'
                    }`}
                  >
                    <div className="font-semibold text-xs">{cfg.label}</div>
                    <div
                      className={`font-studio-mono text-[11px] mt-1 tabular-nums ${
                        active ? 'text-[#E4B343]' : 'text-[#66635B]'
                      }`}
                    >
                      {cfg.width} × {cfg.height}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Slide Selector for Custom ZIP */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[11px] uppercase tracking-wider text-[#4A4842]">
                Slides Included in ZIP ({selectedIndices.length}/{project.slides.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedIndices(
                    selectedIndices.length === project.slides.length
                      ? [activeSlideIndex]
                      : project.slides.map((_, i) => i),
                  )
                }
                className="text-[11px] underline text-[#141414]"
              >
                {selectedIndices.length === project.slides.length ? 'Select Active Only' : 'Select All'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {project.slides.map((s, idx) => {
                const checked = selectedIndices.includes(idx);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleIndex(idx)}
                    className={`px-2.5 py-1 border font-studio-mono text-[11px] tabular-nums ${
                      checked
                        ? 'bg-[#141414] text-white border-[#141414]'
                        : 'bg-white border-[#DCD9D0] text-[#66635B]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Export Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isExporting || selectedIndices.length === 0}
              onClick={() =>
                runExport(() =>
                  exportSlidesAsZip(project, selectedIndices, quality, (done, total) =>
                    setProgress({done, total}),
                  ),
                )
              }
              className="py-3 px-4 bg-[#E63B25] hover:bg-[#CC311D] text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Package className="w-4 h-4" />
              <span>Download ZIP ({selectedIndices.length} Slides)</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() =>
                runExport(() => exportSingleSlidePNG(project, activeSlideIndex, quality))
              }
              className="py-3 px-4 bg-[#141414] hover:bg-[#2C2C2C] text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>Slide {String(activeSlideIndex + 1).padStart(2, '0')} PNG</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() =>
                runExport(() =>
                  exportSlideAnimatedGif(project, activeSlideIndex, (done, total) =>
                    setProgress({
                      done,
                      total,
                      label: 'Encoding animated GIF slide frames...',
                    }),
                  ),
                )
              }
              className={`py-2.5 px-4 border font-medium flex items-center justify-center gap-2 disabled:opacity-50 ${
                activeSlideHasGif
                  ? 'bg-[#1648D4] hover:bg-[#1038AB] text-white border-[#1648D4]'
                  : 'bg-white border-[#DCD9D0] hover:border-[#141414] text-[#141414]'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>
                Slide {String(activeSlideIndex + 1).padStart(2, '0')} Animated GIF
              </span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => runExport(() => exportCarouselOverviewPNG(project))}
              className="py-2.5 px-4 bg-white border border-[#141414] hover:bg-[#EAE8E1] text-[#141414] font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Grid className="w-4 h-4" />
              <span>Overview Contact Sheet PNG</span>
            </button>

            <button
              type="button"
              onClick={() => exportProjectJSON(project)}
              className="sm:col-span-2 py-2.5 px-4 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[#141414] font-medium flex items-center justify-center gap-2"
            >
              <FileJson className="w-4 h-4" />
              <span>Export Editable Project JSON Backup</span>
            </button>
          </div>

          {/* Export to Google Drive Section */}
          <div className="p-3.5 bg-white border border-[#DCD9D0] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CloudUpload className="w-4 h-4 text-[#1648D4]" />
                <div>
                  <div className="font-semibold text-xs text-[#141414]">Export to Google Drive</div>
                  <div className="text-[10px] text-[#66635B]">
                    Saves directly to folder <span className="font-studio-mono">NGAWISM Editorial Exports</span>
                  </div>
                </div>
              </div>
              {!needsAuth && driveToken && driveUser && (
                <button
                  type="button"
                  onClick={handleGoogleSignOut}
                  className="flex items-center gap-1 px-2 py-1 border border-[#DCD9D0] hover:border-[#141414] text-[10px] text-[#55534B]"
                  title="Sign out of Google"
                >
                  <LogOut className="w-3 h-3" />
                  <span>Disconnect</span>
                </button>
              )}
            </div>

            {needsAuth || !driveToken ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <p className="text-[11px] text-[#55534B]">
                  Connect your Google account to save slide PNGs, ZIP packages, animated GIFs, or JSON backups directly to Drive.
                </p>
                <button
                  type="button"
                  disabled={isSigningInDrive}
                  onClick={handleGoogleSignIn}
                  className="inline-flex items-center gap-2.5 px-3.5 py-2 bg-white border border-[#747775] rounded-full hover:bg-[#F8F9FA] text-[#1F1F1F] font-medium text-xs shadow-sm transition-colors shrink-0 disabled:opacity-60"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="w-4 h-4 block shrink-0"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{isSigningInDrive ? 'Connecting...' : 'Sign in with Google'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="px-2.5 py-1.5 bg-[#F4F3EE] border border-[#DCD9D0] flex items-center justify-between text-[11px]">
                  <span className="truncate font-medium text-[#141414]">
                    Connected: {driveUser?.email || driveUser?.displayName || 'Google Account'}
                  </span>
                  <span className="font-studio-mono text-[10px] text-[#2E6B3E]">READY</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={isExporting || selectedIndices.length === 0}
                    onClick={() => runDriveExport('zip')}
                    className="py-2 px-3 bg-[#141414] hover:bg-[#1648D4] text-white text-[11px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>Save ZIP to Drive</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => runDriveExport('slide-png')}
                    className="py-2 px-3 bg-white border border-[#141414] hover:bg-[#EAE8E1] text-[#141414] text-[11px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <CloudUpload className="w-3.5 h-3.5" />
                    <span>Slide PNG to Drive</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => runDriveExport('slide-gif')}
                    className="py-2 px-3 bg-white border border-[#DCD9D0] hover:border-[#1648D4] text-[#141414] text-[11px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>Animated GIF to Drive</span>
                  </button>
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={() => runDriveExport('json')}
                    className="py-2 px-3 bg-white border border-[#DCD9D0] hover:border-[#141414] text-[#141414] text-[11px] font-medium flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Backup JSON to Drive</span>
                  </button>
                </div>
              </div>
            )}

            {driveStatus && (
              <div className="p-2 bg-[#FFF4E5] border border-[#E6B87A] text-[#5C3A0D] text-[11px]">
                {driveStatus}
              </div>
            )}
          </div>

          {progress && (
            <div className="p-3 bg-white border border-[#DCD9D0] space-y-1.5">
              <div className="flex justify-between font-studio-mono text-[11px]">
                <span>{progress.label || 'Rendering high-resolution slides sequentially...'}</span>
                <span>
                  {progress.done} / {progress.total}
                </span>
              </div>
              <div className="h-1.5 bg-[#EAE8E1] overflow-hidden">
                <div
                  style={{width: `${Math.round((progress.done / progress.total) * 100)}%`}}
                  className="h-full bg-[#E63B25] transition-all"
                />
              </div>
            </div>
          )}

          {result && (
            <div
              className={`p-3 border space-y-1.5 ${
                result.success
                  ? 'bg-[#EDF5EE] border-[#9EC5A5] text-[#1D4E27]'
                  : 'bg-[#FDECEC] border-[#E59898] text-[#8E1C1C]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-xs">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {result.success
                      ? result.driveLink
                        ? 'Uploaded to Google Drive'
                        : 'Export Verified & Downloaded'
                      : 'Export Error'}
                  </span>
                </div>
                {result.driveLink && (
                  <a
                    href={result.driveLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1D4E27] text-white text-[10px] hover:opacity-90"
                  >
                    <span>Open in Drive</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              {result.success ? (
                <div className="font-studio-mono text-[11px]">
                  {result.fileCount} file(s)
                  {result.width > 0 ? ` · ${result.width}×${result.height}px` : ''} ·{' '}
                  {(result.byteSize / 1024).toFixed(0)} KB · {result.filenames.slice(0, 4).join(', ')}
                  {result.filenames.length > 4 ? ` +${result.filenames.length - 4} more` : ''}
                </div>
              ) : (
                <div className="text-[11px]">{result.error}</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ProjectsModalProps {
  currentProject: CarouselProject;
  savedProjects: CarouselProject[];
  brandKit: BrandKit | null;
  onClose: () => void;
  onNewProject: () => void;
  onLoadProject: (proj: CarouselProject) => void;
  onDuplicateProject: () => void;
  onDeleteProject: (id: string) => void;
  onImportProject: (proj: CarouselProject) => void;
  onSaveBrandKit: () => void;
  onApplyBrandKit: () => void;
}

export const ProjectsModal: React.FC<ProjectsModalProps> = ({
  currentProject,
  savedProjects,
  brandKit,
  onClose,
  onNewProject,
  onLoadProject,
  onDuplicateProject,
  onDeleteProject,
  onImportProject,
  onSaveBrandKit,
  onApplyBrandKit,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const loaded = await importProjectJSON(file);
      onImportProject(loaded);
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Invalid project JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#FAF9F6] border border-[#141414] shadow-2xl flex flex-col max-h-[88vh]">
        <div className="px-5 py-3.5 border-b border-[#DCD9D0] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            <h2 className="font-studio-display font-bold text-base">Projects & Brand Kit</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 hover:bg-[#EAE8E1]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 text-xs">
          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                onNewProject();
                onClose();
              }}
              className="py-2 px-3 bg-[#141414] text-white font-medium flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Issue</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onDuplicateProject();
                onClose();
              }}
              className="py-2 px-3 bg-white border border-[#DCD9D0] hover:border-[#141414] font-medium"
            >
              Duplicate Current
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="py-2 px-3 bg-white border border-[#DCD9D0] hover:border-[#141414] font-medium flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import JSON</span>
            </button>
            <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          </div>

          {importError && (
            <div className="p-2.5 bg-[#FDECEC] border border-[#E59898] text-[#8E1C1C]">
              {importError}
            </div>
          )}

          {/* Brand Kit */}
          <div className="p-3 bg-white border border-[#DCD9D0] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs">Reusable Brand Kit</span>
              <span className="font-studio-mono text-[10px] text-[#66635B]">
                {brandKit ? brandKit.name : 'Not saved yet'}
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onSaveBrandKit}
                className="flex-1 py-1.5 bg-[#F2F0EA] hover:bg-[#141414] hover:text-white font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Current Colors & Type</span>
              </button>
              <button
                type="button"
                disabled={!brandKit}
                onClick={() => {
                  onApplyBrandKit();
                  onClose();
                }}
                className="flex-1 py-1.5 bg-[#141414] text-white font-medium disabled:opacity-35"
              >
                Apply Brand Kit
              </button>
            </div>
          </div>

          {/* Saved Local Projects */}
          <div className="space-y-2">
            <div className="font-semibold text-[11px] uppercase tracking-wider text-[#4A4842]">
              Saved Local Projects ({savedProjects.length})
            </div>
            <div className="space-y-1.5">
              {savedProjects.map((p) => {
                const isCurrent = p.id === currentProject.id;
                return (
                  <div
                    key={p.id}
                    className={`p-2.5 border bg-white flex items-center justify-between gap-2 ${
                      isCurrent ? 'border-[#E63B25]' : 'border-[#DCD9D0]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onLoadProject(p);
                        onClose();
                      }}
                      className="text-left flex-1 min-w-0"
                    >
                      <div className="font-semibold text-xs truncate">
                        {p.name} {isCurrent ? '(Active)' : ''}
                      </div>
                      <div className="font-studio-mono text-[10px] text-[#66635B]">
                        {p.slides.length} slides · Updated{' '}
                        {new Date(p.updatedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </button>
                    {!isCurrent && (
                      <button
                        type="button"
                        onClick={() => onDeleteProject(p.id)}
                        className="p-1.5 text-[#7A776E] hover:text-[#C62828]"
                        title="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
