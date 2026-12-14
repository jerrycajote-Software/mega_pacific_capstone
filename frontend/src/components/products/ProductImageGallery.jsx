import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Box, Chip, IconButton, Modal, Paper, Stack, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

const ZOOM_SCALE = 2.5;

const getYouTubeEmbedUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=0&rel=0` : null;
};

// Product media gallery with hover zoom, optional video player, thumbnails, and lightbox modal
const ProductImageGallery = ({ images, productName, videoUrl, productType }) => {
  const imgs = useMemo(() => {
    if (!images) return [];
    const list = Array.isArray(images) ? images : [images];
    return list.filter((img) => typeof img === 'string' && img.trim().length > 0);
  }, [images]);

  const hasVideo = Boolean(videoUrl && typeof videoUrl === 'string' && videoUrl.trim());
  const youtubeEmbedUrl = useMemo(() => (hasVideo ? getYouTubeEmbedUrl(videoUrl) : null), [hasVideo, videoUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [imageError, setImageError] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState(() => (imgs.length === 0 && hasVideo ? 'video' : 'image'));
  const imageContainerRef = useRef(null);

  const hasImages = imgs.length > 0 && !imageError;
  const currentImg = imgs[activeIndex] || imgs[0] || null;

  const handleNextImage = (event) => {
    event?.stopPropagation();
    setActiveIndex((prev) => (prev + 1) % imgs.length);
  };

  const handlePreviousImage = (event) => {
    event?.stopPropagation();
    setActiveIndex((prev) => (prev - 1 + imgs.length) % imgs.length);
  };

  const handleMouseMove = useCallback((event) => {
    const container = imageContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) });
  }, []);

  const handleMouseEnter = useCallback(() => setIsZooming(true), []);
  const handleMouseLeave = useCallback(() => setIsZooming(false), []);

  if (!hasImages && !hasVideo) {
    return (
      <Paper
        elevation={0}
        sx={{
          height: { xs: 280, sm: 380, md: 480 },
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '12px',
          bgcolor: '#f8fafc',
          border: '1px dashed #cbd5e1',
          p: 3,
          textAlign: 'center',
          boxShadow: 'none',
        }}
      >
        <Box
          sx={{
            width: 60,
            height: 60,
            borderRadius: '12px',
            bgcolor: '#e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 2,
          }}
        >
          <i className="fi fi-rr-picture" style={{ fontSize: '26px', color: '#475569' }} />
        </Box>
        <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
          No Product Photo Available
        </Typography>
        <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', color: '#64748b', maxWidth: 280, mt: 0.5 }}>
          Photos for this item will appear here once uploaded by our team.
        </Typography>
      </Paper>
    );
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ position: 'relative', width: '100%' }}>
        {productType && (
          <Chip
            label={productType}
            size="small"
            sx={{
              position: 'absolute',
              top: 14,
              left: 14,
              zIndex: 3,
              bgcolor: '#ffffff',
              color: '#0f172a',
              border: '1px solid #e2e8f0',
              borderRadius: '6px',
              fontFamily: '"Inter", sans-serif',
              fontWeight: 700,
              fontSize: '11.5px',
              height: 26,
            }}
          />
        )}

        {selectedMedia === 'video' && hasVideo ? (
          <Paper
            ref={imageContainerRef}
            elevation={0}
            sx={{
              position: 'relative',
              width: '100%',
              height: { xs: 280, sm: 400, md: 480 },
              borderRadius: '12px',
              bgcolor: '#0b1528',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'none',
            }}
          >
            <Chip
              label="Product Video"
              size="small"
              sx={{
                position: 'absolute',
                top: 14,
                right: 14,
                zIndex: 3,
                bgcolor: 'rgba(15, 23, 42, 0.85)',
                color: '#ffffff',
                border: '1px solid rgba(255,255,255,0.16)',
                fontFamily: '"Inter", sans-serif',
                fontWeight: 700,
                fontSize: '11px',
                borderRadius: '6px',
              }}
            />
            {youtubeEmbedUrl ? (
              <Box
                component="iframe"
                src={youtubeEmbedUrl}
                title={`${productName} Product Video`}
                sx={{ width: '100%', height: '100%', border: 'none' }}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <Box
                component="video"
                src={videoUrl}
                controls
                playsInline
                controlsList="nodownload"
                sx={{ width: '100%', height: '100%', objectFit: 'contain', bgcolor: '#0b1528' }}
              />
            )}
          </Paper>
        ) : (
          <Paper
            ref={imageContainerRef}
            elevation={0}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={() => setLightboxOpen(true)}
            sx={{
              position: 'relative',
              width: '100%',
              height: { xs: 280, sm: 400, md: 480 },
              borderRadius: '12px',
              bgcolor: '#ffffff',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'zoom-in',
              boxShadow: 'none',
            }}
          >
            <Box
              component="img"
              src={currentImg}
              alt={`${productName} image ${activeIndex + 1}`}
              onError={() => setImageError(true)}
              draggable={false}
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                maxHeight: '100%',
                maxWidth: '100%',
                width: 'auto',
                height: 'auto',
                objectFit: 'contain',
                transition: 'opacity 0.2s ease',
                opacity: isZooming ? 0 : 1,
                pointerEvents: 'none',
              }}
            />

            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                backgroundImage: `url(${currentImg})`,
                backgroundRepeat: 'no-repeat',
                backgroundSize: `${ZOOM_SCALE * 100}%`,
                backgroundPosition: `${zoomPos.x}% ${zoomPos.y}%`,
                opacity: isZooming ? 1 : 0,
                transition: isZooming ? 'none' : 'opacity 0.2s ease',
                pointerEvents: 'none',
                zIndex: 1,
              }}
            />

            <Box
              sx={{
                position: 'absolute',
                bottom: 12,
                right: 12,
                zIndex: 2,
                px: 1.25,
                py: 0.5,
                borderRadius: '6px',
                bgcolor: 'rgba(15, 23, 42, 0.72)',
                color: '#ffffff',
                fontFamily: '"Inter", sans-serif',
                fontSize: '11px',
                fontWeight: 600,
                opacity: isZooming ? 0 : 0.9,
                transition: 'opacity 0.2s ease',
                pointerEvents: 'none',
              }}
            >
              Click to enlarge
            </Box>
          </Paper>
        )}
      </Box>

      {(imgs.length > 1 || (hasVideo && imgs.length >= 1)) && (
        <Stack direction="row" spacing={1} sx={{ mt: 1.5, overflowX: 'auto', pb: 0.5 }}>
          {hasVideo && (
            <Box
              onClick={() => setSelectedMedia('video')}
              sx={{
                width: 76,
                height: 76,
                flexShrink: 0,
                borderRadius: '8px',
                border: '2px solid',
                borderColor: selectedMedia === 'video' ? '#1e3a8a' : '#e2e8f0',
                cursor: 'pointer',
                bgcolor: '#0b1528',
                color: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 0.5,
              }}
            >
              <i className="fi fi-rr-play" style={{ fontSize: '14px', color: '#ffffff' }} />
              <Typography sx={{ fontFamily: '"Montserrat", sans-serif', fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em' }}>
                VIDEO
              </Typography>
            </Box>
          )}

          {imgs.map((url, index) => {
            const isSelected = selectedMedia === 'image' && index === activeIndex;
            return (
              <Box
                key={index}
                onClick={() => {
                  setSelectedMedia('image');
                  setActiveIndex(index);
                }}
                sx={{
                  width: 76,
                  height: 76,
                  flexShrink: 0,
                  borderRadius: '8px',
                  border: '2px solid',
                  borderColor: isSelected ? '#1e3a8a' : '#e2e8f0',
                  bgcolor: '#ffffff',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  opacity: isSelected ? 1 : 0.72,
                  transition: 'opacity 0.15s ease, border-color 0.15s ease',
                  '&:hover': { opacity: 1, borderColor: '#1e3a8a' },
                }}
              >
                <Box
                  component="img"
                  src={url}
                  alt={`Thumbnail ${index + 1}`}
                  sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </Box>
            );
          })}
        </Stack>
      )}

      <Modal
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(11, 21, 40, 0.88)' }}
      >
        <Box
          sx={{
            position: 'relative',
            width: '92vw',
            height: '90vh',
            outline: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <IconButton
            onClick={() => setLightboxOpen(false)}
            aria-label="Close photo preview"
            sx={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 40,
              height: 40,
              color: '#ffffff',
              bgcolor: 'rgba(15, 23, 42, 0.75)',
              border: '1px solid rgba(255,255,255,0.2)',
              '&:hover': { bgcolor: '#0f172a' },
            }}
          >
            <i className="fi fi-rr-cross" style={{ fontSize: '14px' }} />
          </IconButton>

          <Box
            component="img"
            src={imgs[activeIndex]}
            alt={`${productName} full size`}
            sx={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain', borderRadius: '8px' }}
          />

          {imgs.length > 1 && (
            <>
              <IconButton
                onClick={handlePreviousImage}
                aria-label="Previous photo"
                sx={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%) rotate(180deg)',
                  width: 40,
                  height: 40,
                  color: '#ffffff',
                  bgcolor: 'rgba(15, 23, 42, 0.75)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  '&:hover': { bgcolor: '#0f172a' },
                }}
              >
                <ChevronRightIcon />
              </IconButton>
              <IconButton
                onClick={handleNextImage}
                aria-label="Next photo"
                sx={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 40,
                  height: 40,
                  color: '#ffffff',
                  bgcolor: 'rgba(15, 23, 42, 0.75)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  '&:hover': { bgcolor: '#0f172a' },
                }}
              >
                <ChevronRightIcon />
              </IconButton>
            </>
          )}
        </Box>
      </Modal>
    </Box>
  );
};

export default ProductImageGallery;
