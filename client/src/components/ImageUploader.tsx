import React, { useState } from 'react';
import { UploadCloud, Loader2 } from 'lucide-react';
import { getApiError, uploadImageFile } from '../lib/api';
import { useToast } from '../context/ToastContext';

interface Props {
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export default function ImageUploader({ value, onChange, label = 'Product / Item Image' }: Props) {
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      onChange(url);
      toast('Image uploaded successfully');
    } catch (err) {
      toast(getApiError(err, 'Failed to upload image'), 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <label className="label">{label}</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className="input flex-1"
          placeholder="Paste image URL or upload file →"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <label className="btn-outline shrink-0 cursor-pointer px-4 py-2 text-xs">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
          {uploading ? 'Uploading…' : 'Upload Photo'}
          <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
        </label>
      </div>
      {value && (
        <img
          src={value}
          alt="Preview"
          className="mt-2 h-24 w-32 rounded-xl border border-forest/10 object-cover"
        />
      )}
    </div>
  );
}
