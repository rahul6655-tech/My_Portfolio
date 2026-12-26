import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { FaCloudUploadAlt, FaDownload, FaFilePdf, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';

export default function ResumeField({ profile, onUploaded }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const hasUploadedFile = Boolean(profile?.resumeFileName);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadResume(file);
      toast.success(res.message || 'Resume uploaded!');
      await onUploaded();
    } catch (err) {
      toast.error(err.message || 'Resume upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemove = async () => {
    if (!window.confirm('Remove your uploaded resume file? Visitors will get the auto-generated summary resume instead.')) {
      return;
    }
    setRemoving(true);
    try {
      const res = await adminApi.deleteResume();
      toast.info(res.message || 'Uploaded resume removed.');
      await onUploaded();
    } catch (err) {
      toast.error(err.message || 'Could not remove resume.');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-secondary/30 bg-tint/45 p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <FaFilePdf className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[14px] font-bold text-dark">Resume File (PDF / DOC / DOCX)</p>
            <p className="text-[12px] text-light">
              {hasUploadedFile
                ? `Active file: ${profile.resumeOriginalName || profile.resumeFileName}`
                : 'No file uploaded yet — Download Resume currently auto-generates a .txt resume from your profile data.'}
            </p>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFile}
          className="hidden"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn-primary rounded-lg py-2 text-[13px]"
        >
          <FaCloudUploadAlt className="h-4 w-4" />
          {uploading ? 'Uploading...' : hasUploadedFile ? 'Replace Resume' : 'Upload Resume'}
        </button>

        <a
          href="/api/public/resume"
          download
          className="btn-outline py-2 text-[13px]"
        >
          <FaDownload className="h-3.5 w-3.5 text-secondary" />
          Test Download
        </a>

        {hasUploadedFile && (
          <button
            type="button"
            onClick={handleRemove}
            disabled={removing}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-primary/40 bg-white px-4 py-2 text-[13px] font-medium text-primary transition hover:bg-primary hover:text-white disabled:opacity-60"
          >
            <FaTrash className="h-3 w-3" />
            {removing ? 'Removing...' : 'Remove File'}
          </button>
        )}
      </div>
    </div>
  );
}
