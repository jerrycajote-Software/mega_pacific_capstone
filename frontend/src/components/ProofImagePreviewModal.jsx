import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CustomCloseIcon as CloseIcon } from './icons';

// Reusable modal for viewing uploaded proof photos in full size without blocked data-URL tabs
const ProofImagePreviewModal = ({
  open = false,
  imageUrl = '',
  title = 'Uploaded Proof Photo',
  subtitle = '',
  downloadFileName = 'proof-photo.jpg',
  onClose,
}) => {
  const [hasImageError, setHasImageError] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  // Reset image error and download flags whenever a new image or modal session opens
  useEffect(() => {
    setHasImageError(false);
    setIsDownloading(false);
  }, [imageUrl, open]);

  if (!open || !imageUrl) return null;

  const triggerFileDownload = (href) => {
    const link = document.createElement('a');
    link.href = href;
    link.download = downloadFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Download data URIs directly or fetch remote CDN images as a blob so browsers save instead of navigating away
  const handleDownloadProofImage = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const trimmedUrl = String(imageUrl || '').trim();
      if (trimmedUrl.startsWith('data:') || trimmedUrl.startsWith('blob:')) {
        triggerFileDownload(trimmedUrl);
        return;
      }

      const response = await fetch(trimmedUrl);
      if (!response.ok) {
        throw new Error(`Image download failed with status ${response.status}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      triggerFileDownload(objectUrl);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (err) {
      console.error('Failed to download proof image directly, opening in new tab:', err);
      window.open(imageUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setIsDownloading(false);
    }
  };

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="proof-image-preview-title"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1600,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '760px',
          maxHeight: '92vh',
          backgroundColor: 'var(--bg-secondary, #ffffff)',
          color: 'var(--text-primary, #0f172a)',
          borderRadius: '16px',
          border: '1px solid var(--border, #e2e8f0)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.35)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header with title, optional timestamp subtitle, and close button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border, #e2e8f0)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h3
              id="proof-image-preview-title"
              style={{
                margin: 0,
                fontSize: '1rem',
                fontWeight: 800,
                color: 'var(--text-primary, #0f172a)',
              }}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                style={{
                  margin: '3px 0 0',
                  fontSize: '0.78rem',
                  color: 'var(--text-muted, #64748b)',
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof image preview"
            style={{
              width: 34,
              height: 34,
              borderRadius: '10px',
              border: '1px solid var(--border, #e2e8f0)',
              backgroundColor: 'var(--bg-primary, #f8fafc)',
              color: 'var(--text-muted, #64748b)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            <CloseIcon sx={{ fontSize: 18 }} />
          </button>
        </div>

        {/* Full-resolution image viewport */}
        <div
          style={{
            padding: '20px',
            backgroundColor: 'var(--bg-primary, #f8fafc)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'auto',
            minHeight: '240px',
          }}
        >
          {hasImageError ? (
            <div style={{ textAlign: 'center', padding: '24px 12px', color: 'var(--text-muted, #64748b)', fontSize: '0.88rem' }}>
              Unable to display this proof photo. Please contact support or try downloading the image below.
            </div>
          ) : (
            <img
              src={imageUrl}
              alt={title}
              onError={() => setHasImageError(true)}
              style={{
                maxWidth: '100%',
                maxHeight: '68vh',
                objectFit: 'contain',
                borderRadius: '10px',
                border: '1px solid var(--border, #e2e8f0)',
                backgroundColor: '#ffffff',
                display: 'block',
              }}
            />
          )}
        </div>

        {/* Footer action bar */}
        <div
          style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border, #e2e8f0)',
            backgroundColor: 'var(--bg-secondary, #ffffff)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <button
            type="button"
            onClick={handleDownloadProofImage}
            disabled={isDownloading}
            style={{
              padding: '9px 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#1e3a8a',
              color: '#ffffff',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: isDownloading ? 'not-allowed' : 'pointer',
              opacity: isDownloading ? 0.7 : 1,
            }}
          >
            {isDownloading ? 'Downloading Proof Image...' : 'Download Proof Image'}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
};

export default ProofImagePreviewModal;
