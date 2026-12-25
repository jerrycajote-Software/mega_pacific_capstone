import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Box, Chip, IconButton, Modal, Stack, Typography } from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ProductDesignPreviewBar from './ProductDesignPreviewBar';
import { buildDesignPreviewSummaryText } from '../../utils/capture3DDesignPreview';

const ZOOM_SCALE = 2.5;

const getYouTubeEmbedUrl = (url) => {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/i);
  return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=0&rel=0` : null;
};


const ProductImageGallery = ({
  images,
  productName,
  videoUrl,
  productType,
  designPreview = null,
  previewMatch = { matches: true, changedFields: [] },
  refreshActionHint = 'Return to 3D Customization',
}) => {
  const galleryItems = useMemo(() => {
    const items = [];
    if (designPreview?.imageUrl) {
      items.push({
        url: designPreview.imageUrl,
        isDesignPreview: true,
        alt: `${productName} finished 3D design preview`,
      });
    }
    if (images) {
      const list = Array.isArray(images) ? images : [images];
      list
        .filter((img) => typeof img === 'string' && img.trim().length > 0)
        .forEach((url, index) => {
          items.push({
            url,
            isDesignPreview: false,
            alt: `${productName} image ${index + 1}`,
          });
        });
    }
    return items;
  }, [images, designPreview, productName]);

  const hasVideo = Boolean(videoUrl && typeof videoUrl === 'string' && videoUrl.trim());
  const youtubeEmbedUrl = useMemo(() => (hasVideo ? getYouTubeEmbedUrl(videoUrl) : null), [hasVideo, videoUrl]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [brokenIndices, setBrokenIndices] = useState({});
  const [selectedMedia, setSelectedMedia] = useState(() => (galleryItems.length === 0 && hasVideo ? 'video' : 'image'));
  const imageContainerRef = useRef(null);

  const validItems = useMemo(
    () => galleryItems.filter((_, idx) => !brokenIndices[idx]),
    [galleryItems, brokenIndices]
  );
  const hasImages = validItems.length > 0;
  const firstValidIndex = galleryItems.findIndex((_, idx) => !brokenIndices[idx]);
  const safeActiveIndex =
    galleryItems[activeIndex] && !brokenIndices[activeIndex]
      ? activeIndex
      : firstValidIndex >= 0
      ? firstValidIndex
      : 0;
  const currentItem = galleryItems[safeActiveIndex] && !brokenIndices[safeActiveIndex]
    ? galleryItems[safeActiveIndex]
    : null;
  const currentImg = currentItem?.url || null;
  const isViewingDesignSlide = selectedMedia === 'image' && Boolean(currentItem?.isDesignPreview);
  const designPreviewSummary = useMemo(
    () => buildDesignPreviewSummaryText(designPreview),
    [designPreview]
  );

  const handleNextImage = (event) => {
    event?.stopPropagation();
    if (galleryItems.length === 0) return;
    setActiveIndex((prev) => (prev + 1) % galleryItems.length);
  };

  const handlePreviousImage = (event) => {
    event?.stopPropagation();
    if (galleryItems.length === 0) return;
    setActiveIndex((prev) => (prev - 1 + galleryItems.length) % galleryItems.length);
  };

  const handleImageError = (failedIndex) => {
    setBrokenIndices((prev) => ({ ...prev, [failedIndex]: true }));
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
      <Box
        sx={{
          height: { xs: 280, sm: 380, md: 460 },
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: '6px',
          bgcolor: '#f1f5f9',
          p: 3,
          textAlign: 'center',
        }}
      >
        <Box
          sx={{
            width: 52,
            height: 52,
            borderRadius: '8px',
            bgcolor: '#e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            mb: 1.75,
          }}
        >
          <i className="fi fi-rr-picture" style={{ fontSize: '22px', color: '#475569' }} />
        </Box>
        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>
          No Product Photo Available
        </Typography>
        <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '13px', color: '#64748b', maxWidth: 280, mt: 0.5 }}>
          Photos for this item will appear here once uploaded by our team.
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ position: 'relative', width: '100%' }}>
        {isViewingDesignSlide ? (
          <Chip
            label="Your 3D Design"
            size="small"
            sx={{
              position: 'absolute',
              top: 14,
              left: 14,
              zIndex: 3,
              bgcolor: '#1e3a8a',
              color: '#ffffff',
              borderRadius: '6px',
              fontFamily: '"Roboto", sans-serif',
              fontWeight: 700,
              fontSize: '11.5px',
              height: 26,
            }}
          />
        ) : (
          productType && (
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
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '11.5px',
                height: 26,
              }}
            />
          )
        )}

        {selectedMedia === 'video' && hasVideo ? (
          <Box
            ref={imageContainerRef}
            sx={{
              position: 'relative',
              width: '100%',
              height: { xs: 280, sm: 400, md: 460 },
              borderRadius: '6px',
              bgcolor: '#0b1528',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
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
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '11px',
                borderRadius: '4px',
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
          </Box>
        ) : (
          <Box
            ref={imageContainerRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onClick={() => setLightboxOpen(true)}
            sx={{
              position: 'relative',
              width: '100%',
              height: { xs: 280, sm: 400, md: 460 },
              borderRadius: '6px',
              bgcolor: '#f8fafc',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'zoom-in',
            }}
          >
            <Box
              component="img"
              src={currentImg}
              alt={currentItem?.alt || `${productName} image ${safeActiveIndex + 1}`}
              onError={() => handleImageError(safeActiveIndex)}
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
                backgroundImage: currentImg ? `url("${currentImg}")` : 'none',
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
                fontFamily: '"Roboto", sans-serif',
                fontSize: '11px',
                fontWeight: 600,
                opacity: isZooming ? 0 : 0.9,
                transition: 'opacity 0.2s ease',
                pointerEvents: 'none',
              }}
            >
              Click to enlarge
            </Box>
          </Box>
        )}
      </Box>

      {(galleryItems.length > 1 || (hasVideo && galleryItems.length >= 1)) && (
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
              <Typography sx={{ fontFamily: '"Roboto", sans-serif', fontSize: '10px', fontWeight: 700, letterSpacing: '0.06em' }}>
                VIDEO
              </Typography>
            </Box>
          )}

          {galleryItems.map((item, index) => {
            if (brokenIndices[index]) return null;
            const isSelected = selectedMedia === 'image' && index === safeActiveIndex;
            return (
              <Box
                key={`${item.isDesignPreview ? '3d-preview' : 'photo'}-${index}`}
                onClick={() => {
                  setSelectedMedia('image');
                  setActiveIndex(index);
                }}
                sx={{
                  position: 'relative',
                  width: 76,
                  height: 76,
                  flexShrink: 0,
                  borderRadius: '8px',
                  border: '2px solid',
                  borderColor: isSelected ? '#1e3a8a' : '#e2e8f0',
                  bgcolor: item.isDesignPreview ? '#f8fafc' : '#ffffff',
                  overflow: 'hidden',
                  cursor: 'pointer',
                  opacity: isSelected ? 1 : 0.72,
                  transition: 'opacity 0.15s ease, border-color 0.15s ease',
                  '&:hover': { opacity: 1, borderColor: '#1e3a8a' },
                }}
              >
                <Box
                  component="img"
                  src={item.url}
                  alt={item.isDesignPreview ? 'Your 3D Design thumbnail' : `Thumbnail ${index + 1}`}
                  onError={() => handleImageError(index)}
                  sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                {item.isDesignPreview && (
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 4,
                      left: 4,
                      px: 0.6,
                      py: 0.15,
                      borderRadius: '4px',
                      bgcolor: 'rgba(15, 23, 42, 0.85)',
                      color: '#ffffff',
                      fontFamily: '"Roboto", sans-serif',
                      fontSize: '9px',
                      fontWeight: 700,
                      lineHeight: 1.2,
                    }}
                  >
                    3D
                  </Box>
                )}
              </Box>
            );
          })}
        </Stack>
      )}

      {designPreview?.imageUrl && (
        <ProductDesignPreviewBar
          designPreview={designPreview}
          previewMatch={previewMatch}
          isViewingDesignSlide={isViewingDesignSlide}
          refreshActionHint={refreshActionHint}
        />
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
          {currentItem?.isDesignPreview && (
            <Chip
              label="Your 3D Design"
              size="small"
              sx={{
                position: 'absolute',
                top: 16,
                left: 16,
                zIndex: 3,
                bgcolor: '#1e3a8a',
                color: '#ffffff',
                borderRadius: '6px',
                fontFamily: '"Roboto", sans-serif',
                fontWeight: 700,
                fontSize: '12px',
                height: 28,
              }}
            />
          )}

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
            src={currentImg}
            alt={currentItem?.isDesignPreview ? `${productName} finished 3D design full size` : `${productName} full size`}
            sx={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain', borderRadius: '8px' }}
          />

          {currentItem?.isDesignPreview && designPreviewSummary && (
            <Box
              sx={{
                position: 'absolute',
                bottom: 16,
                left: '50%',
                transform: 'translateX(-50%)',
                px: 2,
                py: 0.75,
                borderRadius: '6px',
                bgcolor: 'rgba(15, 23, 42, 0.82)',
                color: '#f8fafc',
                fontFamily: '"Roboto", sans-serif',
                fontSize: '12.5px',
                fontWeight: 600,
                textAlign: 'center',
                maxWidth: '88%',
              }}
            >
              {designPreviewSummary}
            </Box>
          )}

          {galleryItems.length > 1 && (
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
