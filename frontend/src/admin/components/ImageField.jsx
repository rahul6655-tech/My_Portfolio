import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { FaCloudUploadAlt, FaTrash } from 'react-icons/fa';
import { adminApi } from '../../services/api.js';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export default function ImageField({
  label,
  value,
  onChange,
  error,
  placeholder = 'Upload an image or paste https:// URL',
  allowRemove = true,
  helperText = '',
  shape = 'rect',
}) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Please pick a PNG, JPG, WebP, or GIF image.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('Image must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const res = await adminApi.uploadImage(file);
      onChange(res.url);
      toast.success('Image uploaded! Click Save to publish.');
    } catch (err) {
      toast.error(err.message || 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleRemove = () => {
    onChange('');
    toast.info('Photo cleared — click Save to apply.');
  };

  return (
    <div>
      <label className="mb-1 block text-[13px] font-medium text-dark">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`input-field flex-1 ${error ? 'input-error' : ''}`}
        />
        <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={handleFile} className="hidden" />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn-outline shrink-0 justify-center py-2.5"
        >
          <FaCloudUploadAlt className="h-4 w-4 text-secondary" />
          {uploading ? 'Uploading...' : 'Upload'}
        </button>
        {allowRemove && value && (
          <button
            type="button"
            onClick={handleRemove}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-primary/40 bg-white px-4 py-2.5 text-[14px] font-medium text-primary transition hover:bg-primary hover:text-white active:scale-[0.98]"
          >
            <FaTrash className="h-3.5 w-3.5" />
            Remove
          </button>
        )}
      </div>
      {helperText && <p className="mt-1 text-[12px] text-light">{helperText}</p>}
      {error && <p className="mt-1 text-[12px] text-primary">{error}</p>}
      {value && (
        <div
          className={`mt-2.5 overflow-hidden border border-divider bg-tint ${
            shape === 'circle' ? 'h-24 w-24 rounded-full' : 'h-24 w-36 rounded-lg'
          }`}
        >
          <img
            src={value}
            alt="Preview"
            className={`h-full w-full object-cover ${shape === 'circle' ? 'object-top' : ''}`}
          />
        </div>
      )}
    </div>
  );
}
