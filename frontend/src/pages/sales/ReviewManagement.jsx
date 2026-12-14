import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Rating, Avatar, Tooltip, CircularProgress, Alert, Box } from '@mui/material';
import {
  CustomEmptyReviewsIcon,
  CustomSearchIcon as SearchIcon,
  CustomCloseIcon as CloseIcon,
  CustomVerifiedIcon as VerifiedIcon,
  CustomPhotoLibraryOutlinedIcon as PhotoLibraryOutlinedIcon,
  CustomClearIcon as ClearIcon,
  CustomInventory2OutlinedIcon as Inventory2OutlinedIcon
} from '../../components/icons';

const QUICK_REPLY_TEMPLATES = [
  { label: 'Gratitude', text: 'Thank you for your 5-star review! We are delighted to supply premium roofing materials for your project.' },
  { label: 'Quality Guarantee', text: 'Thank you for choosing Mega Pacific! We take immense pride in delivering top-grade durability and service.' },
  { label: 'Issue Follow-up', text: 'Thank you for your feedback. We apologize for the inconvenience and our support team will reach out directly to resolve this.' },
  { label: 'Appreciation', text: 'We truly appreciate your review! Please feel free to reach out to us if you need any further materials or assistance.' },
];

const ReviewManagement = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const [replyReviewId, setReplyReviewId] = useState(null);
  const [replyComment, setReplyComment] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState('');
  const [replySuccess, setReplySuccess] = useState('');
  const [activeLightbox, setActiveLightbox] = useState(null);

  const fetchReviews = async () => {
    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.get(`${API_URL}/api/sales/reviews`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data.success) {
        setReviews(res.data.data || []);
      }
    } catch (err) {
      console.error('Failed to fetch reviews', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
    const handleFocus = () => fetchReviews();
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, []);

  const handleOpenReplyModal = (review) => {
    setReplyReviewId(review.id);
    setReplyComment(review.reply ? review.reply.comment : '');
    setReplyError('');
    setReplySuccess('');
  };

  const handleCloseReplyModal = () => {
    setReplyReviewId(null);
    setReplyComment('');
    setReplyError('');
    setReplySuccess('');
  };

  const handlePublishReviewReply = async () => {
    if (!replyComment.trim()) {
      setReplyError('Reply comment cannot be empty.');
      return;
    }

    setSubmittingReply(true);
    setReplyError('');
    setReplySuccess('');

    try {
      const token = localStorage.getItem('appToken');
      const API_URL = import.meta.env.VITE_API_URL || '';
      const res = await axios.post(
        `${API_URL}/api/sales/reviews/${replyReviewId}/reply`,
        { comment: replyComment },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setReplySuccess('Reply saved successfully.');
        await fetchReviews();
        setTimeout(() => {
          handleCloseReplyModal();
        }, 900);
      }
    } catch (err) {
      console.error('Failed to save reply', err);
      setReplyError(err.response?.data?.message || 'Failed to submit reply.');
    } finally {
      setSubmittingReply(false);
    }
  };

  const metrics = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return { total: 0, average: '0.0', unreplied: 0, replied: 0, positivePct: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } };
    }

    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const average = (sum / total).toFixed(1);
    const unreplied = reviews.filter((r) => !r.reply).length;
    const replied = reviews.filter((r) => Boolean(r.reply)).length;
    const positiveCount = reviews.filter((r) => Number(r.rating) >= 4).length;
    const positivePct = Math.round((positiveCount / total) * 100);

    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach((r) => {
      const rating = Math.round(Number(r.rating) || 0);
      if (distribution[rating] !== undefined) distribution[rating] += 1;
    });

    return { total, average, unreplied, replied, positivePct, distribution };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    const list = reviews.filter((review) => {
      const productName = review.product?.name || '';
      const customerName = review.user?.customerProfile?.name || review.user?.name || '';
      const customerEmail = review.user?.email || '';
      const comment = review.comment || '';
      const title = review.title || '';

      const query = searchTerm.toLowerCase();
      const matchesSearch =
        productName.toLowerCase().includes(query) ||
        customerName.toLowerCase().includes(query) ||
        customerEmail.toLowerCase().includes(query) ||
        comment.toLowerCase().includes(query) ||
        title.toLowerCase().includes(query);

      let matchesTab = true;
      if (activeTab === 'Unreplied') matchesTab = !review.reply;
      else if (activeTab === 'Replied') matchesTab = Boolean(review.reply);
      else if (activeTab === '5Stars') matchesTab = Number(review.rating) === 5;
      else if (activeTab === 'Critical') matchesTab = Number(review.rating) <= 2;

      return matchesSearch && matchesTab;
    });

    list.sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'highest') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'lowest') return (a.rating || 0) - (b.rating || 0);
      return 0;
    });

    return list;
  }, [reviews, searchTerm, activeTab, sortBy]);

  const getCustomerName = (review) => {
    return review.user?.customerProfile?.name || review.user?.name || review.user?.email?.split('@')[0] || 'Customer';
  };

  const getStaffName = (reply) => {
    return reply?.user?.salesProfile?.name || reply?.user?.adminProfile?.name || reply?.user?.name || 'Mega Pacific Sales Team';
  };

  const formatRelativeTime = (dateString) => {
    const date = new Date(dateString);
    const diffSec = Math.floor((new Date() - date) / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay > 30) return date.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
    if (diffDay > 0) return `${diffDay}d ago`;
    if (diffHour > 0) return `${diffHour}h ago`;
    if (diffMin > 0) return `${diffMin}m ago`;
    return 'Just now';
  };

  const getRatingTone = (rating) => {
    if (rating >= 4.5) return { bg: 'rgba(22, 163, 74, 0.12)', text: '#15803d' };
    if (rating >= 3.5) return { bg: 'rgba(37, 99, 235, 0.12)', text: '#1d4ed8' };
    if (rating >= 2.5) return { bg: 'rgba(245, 158, 11, 0.14)', text: '#b45309' };
    return { bg: 'rgba(239, 68, 68, 0.12)', text: '#b91c1c' };
  };

  if (loading) {
    return (
      <div className="erp-surface" style={{ minHeight: '55vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
        <CircularProgress size={28} sx={{ color: 'var(--erp-accent)' }} />
        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>
          Loading Product Reviews...
        </span>
      </div>
    );
  }

  const replyingReview = reviews.find((r) => r.id === replyReviewId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', paddingBottom: '24px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 700, color: 'var(--erp-text)', letterSpacing: '-0.02em' }}>
          Product Reviews
        </h1>
        <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: 'var(--erp-text-muted)' }}>
          Monitor product ratings and post official Sales replies to verified customer purchases.
        </p>
      </div>

      {/* Joined 4-Column Summary Strip */}
      <Box
        className="erp-surface"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', xl: 'repeat(4, minmax(0, 1fr))' },
          overflow: 'hidden',
          '& > div': {
            p: '16px 20px',
            borderBottom: { xs: '1px solid var(--erp-border)', xl: 'none' },
            borderRight: { sm: '1px solid var(--erp-border)' },
          },
          '& > div:last-child': { borderBottom: 'none', borderRight: 'none' },
          '& > div:nth-of-type(2)': { borderRight: { xs: 'none', sm: 'none', xl: '1px solid var(--erp-border)' } },
          '& > div:nth-of-type(3)': { borderBottom: { xs: '1px solid var(--erp-border)', sm: 'none' } },
        }}
      >
        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Overall Rating</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4 }}>
            {metrics.average} / 5.0
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
            <Rating value={Number(metrics.average) || 0} precision={0.1} readOnly size="small" />
            <span className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-muted)' }}>({metrics.total})</span>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Awaiting Reply</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: metrics.unreplied > 0 ? '#d97706' : 'var(--erp-text)', marginTop: 4 }}>
            {metrics.unreplied}
          </div>
          <div style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', marginTop: 4 }}>
            {metrics.unreplied > 0 ? 'Reviews needing a reply' : 'All reviews replied'}
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Satisfaction Score</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4 }}>
            {metrics.positivePct}%
          </div>
          <div style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', marginTop: 4 }}>
            4 &amp; 5 star ratings
          </div>
        </div>

        <div>
          <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--erp-text-muted)' }}>Reply Rate</div>
          <div className="erp-tabular" style={{ fontSize: '24px', fontWeight: 700, color: 'var(--erp-text)', marginTop: 4 }}>
            {metrics.total > 0 ? Math.round((metrics.replied / metrics.total) * 100) : 0}%
          </div>
          <div className="erp-tabular" style={{ fontSize: '12px', color: 'var(--erp-text-secondary)', marginTop: 4 }}>
            {metrics.replied} of {metrics.total} replied
          </div>
        </div>
      </Box>

      {/* Filter Tabs + Search + Sort Toolbar */}
      <div className="erp-surface" style={{ padding: '0 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflowX: 'auto' }}>
          {[
            { id: 'All', label: 'All Reviews', count: metrics.total },
            { id: 'Unreplied', label: 'Needs Reply', count: metrics.unreplied },
            { id: 'Replied', label: 'Replied', count: metrics.replied },
            { id: '5Stars', label: '5 Stars', count: metrics.distribution[5] },
            { id: 'Critical', label: 'Critical (1-2★)', count: (metrics.distribution[1] || 0) + (metrics.distribution[2] || 0) },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '11px 12px',
                  border: 'none',
                  borderBottom: isActive ? '2px solid var(--erp-accent)' : '2px solid transparent',
                  background: 'transparent',
                  color: isActive ? 'var(--erp-accent-text)' : 'var(--erp-text-secondary)',
                  fontSize: '12.5px',
                  fontWeight: isActive ? 600 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                <span>{tab.label}</span>
                <span
                  className="erp-tabular"
                  style={{
                    padding: '1px 6px',
                    borderRadius: 4,
                    fontSize: '11px',
                    fontWeight: 600,
                    backgroundColor: 'var(--erp-subtle)',
                    color: 'var(--erp-text-muted)',
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', width: 230 }}>
            <SearchIcon sx={{ fontSize: 16, color: 'var(--erp-text-muted)', position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              placeholder="Search product or customer..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                height: 36,
                backgroundColor: 'var(--erp-canvas)',
                border: '1px solid var(--erp-border)',
                padding: '0 28px 0 32px',
                borderRadius: 6,
                color: 'var(--erp-text)',
                fontSize: '12.5px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                aria-label="Clear search"
                style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--erp-text-muted)', cursor: 'pointer', display: 'flex' }}
              >
                <ClearIcon sx={{ fontSize: 14 }} />
              </button>
            )}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort product reviews"
            style={{
              height: 36,
              backgroundColor: 'var(--erp-canvas)',
              border: '1px solid var(--erp-border)',
              padding: '0 10px',
              borderRadius: 6,
              color: 'var(--erp-text)',
              fontSize: '12.5px',
              outline: 'none',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="highest">Highest Rating</option>
            <option value="lowest">Lowest Rating</option>
          </select>
        </div>
      </div>

      {/* Reviews List */}
      {filteredReviews.length === 0 ? (
        <div className="erp-surface" style={{ padding: '48px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <CustomEmptyReviewsIcon size={54} />
          <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--erp-text)' }}>
            No reviews found matching your filters
          </div>
          <div style={{ fontSize: '12.5px', color: 'var(--erp-text-muted)', maxWidth: 400 }}>
            {searchTerm ? 'Try adjusting your search keywords or clearing the filter.' : 'Customer product reviews will appear here as orders are completed.'}
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredReviews.map((review) => {
            const customerName = getCustomerName(review);
            const ratingTone = getRatingTone(Number(review.rating) || 5);
            const hasImages = review.imageUrls && review.imageUrls.length > 0;

            return (
              <div key={review.id} className="erp-surface" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 46,
                        height: 46,
                        borderRadius: 6,
                        backgroundColor: 'var(--erp-subtle)',
                        border: '1px solid var(--erp-border)',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {review.product?.imageUrl ? (
                        <img src={review.product.imageUrl} alt={review.product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <Inventory2OutlinedIcon sx={{ fontSize: 20, color: 'var(--erp-text-muted)' }} />
                      )}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--erp-text)' }}>
                          {review.product?.name || 'Roofing Product'}
                        </span>
                        {review.product?.type && (
                          <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: 4, backgroundColor: 'var(--erp-subtle)', color: 'var(--erp-text-muted)' }}>
                            {review.product.type}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                        <span className="erp-tabular" style={{ fontSize: '12px', fontWeight: 700, padding: '1px 6px', borderRadius: 4, backgroundColor: ratingTone.bg, color: ratingTone.text }}>
                          {(Number(review.rating) || 5).toFixed(1)}
                        </span>
                        <Rating value={Number(review.rating) || 5} precision={0.5} size="small" readOnly />
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'flex-end' }}>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--erp-text)' }}>{customerName}</span>
                        <Tooltip title="Verified Customer Purchase">
                          <VerifiedIcon sx={{ fontSize: 14, color: 'var(--erp-accent)' }} />
                        </Tooltip>
                      </div>
                      <div style={{ fontSize: '11.5px', color: 'var(--erp-text-muted)' }}>
                        {review.user?.email} · {formatRelativeTime(review.createdAt)}
                      </div>
                    </div>
                    <Avatar
                      src={review.user?.avatarUrl || review.user?.customerProfile?.avatarUrl || '/default-profile.png'}
                      alt={customerName}
                      sx={{ width: 34, height: 34, borderRadius: '6px' }}
                    />
                  </div>
                </div>

                <div style={{ padding: '12px 14px', borderRadius: 6, backgroundColor: 'var(--erp-canvas)', border: '1px solid var(--erp-border)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {review.title && (
                    <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--erp-text)' }}>{review.title}</div>
                  )}
                  <div style={{ fontSize: '13px', color: 'var(--erp-text)', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                    {review.comment || 'No written comment provided.'}
                  </div>

                  {hasImages && (
                    <div style={{ marginTop: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '11.5px', color: 'var(--erp-text-muted)', marginBottom: 6, fontWeight: 600 }}>
                        <PhotoLibraryOutlinedIcon sx={{ fontSize: 14 }} />
                        Attached Photos ({review.imageUrls.length})
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {review.imageUrls.map((img, idx) => (
                          <div
                            key={idx}
                            onClick={() => setActiveLightbox({ images: review.imageUrls, index: idx, title: `${customerName}'s Review Photos` })}
                            style={{ width: 72, height: 72, borderRadius: 6, overflow: 'hidden', border: '1px solid var(--erp-border)', cursor: 'pointer' }}
                          >
                            <img src={img} alt={`review-${idx}`} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {review.reply ? (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: 6,
                      backgroundColor: 'var(--erp-accent-soft)',
                      border: '1px solid var(--erp-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--erp-accent-text)' }}>
                        {getStaffName(review.reply)} · Official Sales Reply
                      </span>
                      <button
                        type="button"
                        onClick={() => handleOpenReplyModal(review)}
                        className="erp-btn-secondary"
                        style={{ height: 28, padding: '0 10px', fontSize: '12px' }}
                      >
                        Edit Reply
                      </button>
                    </div>
                    <div style={{ fontSize: '13px', color: 'var(--erp-text)', lineHeight: 1.55 }}>
                      {review.reply.comment}
                    </div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: '12px', color: 'var(--erp-text-muted)' }}>
                      No staff response recorded yet.
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenReplyModal(review)}
                      className="erp-btn-primary"
                      style={{ height: 34, fontSize: '12.5px' }}
                    >
                      Reply to Review
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Backdrop-Safe Reply Modal with Equal-Width Footer Buttons */}
      {replyReviewId !== null && replyingReview && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reply to customer review"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1200,
            background: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            className="erp-surface"
            style={{
              width: '100%',
              maxWidth: 540,
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 24px 56px rgba(15, 23, 42, 0.2)',
            }}
          >
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--erp-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--erp-text)' }}>
                  {replyingReview.reply ? 'Edit Sales Reply' : 'Post Sales Reply'}
                </h3>
                <div style={{ fontSize: '12px', color: 'var(--erp-text-muted)', marginTop: 2 }}>
                  Replying to {getCustomerName(replyingReview)} on {replyingReview.product?.name}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseReplyModal}
                aria-label="Close reply dialog"
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 6,
                  border: '1px solid var(--erp-border)',
                  backgroundColor: 'var(--erp-surface)',
                  color: 'var(--erp-text-muted)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CloseIcon sx={{ fontSize: 16 }} />
              </button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '10px 12px', borderRadius: 6, backgroundColor: 'var(--erp-subtle)', border: '1px solid var(--erp-border)', fontSize: '12.5px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <Rating value={Number(replyingReview.rating) || 5} size="small" readOnly />
                  <strong style={{ color: 'var(--erp-text)' }}>{replyingReview.title || 'Customer Review'}</strong>
                </div>
                <div style={{ color: 'var(--erp-text-secondary)' }}>
                  &ldquo;{replyingReview.comment}&rdquo;
                </div>
              </div>

              <div>
                <div style={{ fontSize: '11.5px', fontWeight: 600, color: 'var(--erp-text-muted)', marginBottom: 6 }}>
                  Quick Response Templates
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {QUICK_REPLY_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.label}
                      type="button"
                      onClick={() => setReplyComment(tpl.text)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: 4,
                        backgroundColor: 'var(--erp-subtle)',
                        border: '1px solid var(--erp-border)',
                        color: 'var(--erp-text)',
                        fontSize: '12px',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              {replyError && <Alert severity="error">{replyError}</Alert>}
              {replySuccess && <Alert severity="success">{replySuccess}</Alert>}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="sales-review-reply-textarea" style={{ fontSize: '12px', fontWeight: 600, color: 'var(--erp-text)' }}>
                    Official Sales Response
                  </label>
                  <span className="erp-tabular" style={{ fontSize: '11.5px', color: 'var(--erp-text-muted)' }}>
                    {replyComment.length} characters
                  </span>
                </div>
                <textarea
                  id="sales-review-reply-textarea"
                  value={replyComment}
                  onChange={(e) => setReplyComment(e.target.value)}
                  placeholder="Type a clear, helpful reply to the customer..."
                  rows={4}
                  style={{
                    width: '100%',
                    backgroundColor: 'var(--erp-canvas)',
                    border: '1px solid var(--erp-border)',
                    padding: '10px 12px',
                    borderRadius: 6,
                    color: 'var(--erp-text)',
                    fontSize: '13px',
                    outline: 'none',
                    resize: 'vertical',
                    lineHeight: 1.5,
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
              </div>
            </div>

            <div
              style={{
                padding: '14px 20px',
                borderTop: '1px solid var(--erp-border)',
                backgroundColor: 'var(--erp-subtle)',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '10px',
                alignItems: 'stretch',
              }}
            >
              <button
                type="button"
                onClick={handleCloseReplyModal}
                disabled={submittingReply}
                className="erp-btn-secondary"
                style={{ minHeight: 40 }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePublishReviewReply}
                disabled={submittingReply || !replyComment.trim()}
                className="erp-btn-primary"
                style={{ minHeight: 40 }}
              >
                {submittingReply ? <CircularProgress size={16} color="inherit" /> : 'Publish Sales Reply'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {activeLightbox && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1300,
            background: 'rgba(15, 23, 42, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <div style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', color: '#ffffff', alignItems: 'center' }}>
              <span style={{ fontSize: '14px', fontWeight: 600 }}>{activeLightbox.title}</span>
              <button
                type="button"
                onClick={() => setActiveLightbox(null)}
                aria-label="Close photo preview"
                style={{ background: 'rgba(255,255,255,0.15)', border: 'none', color: '#ffffff', padding: 6, borderRadius: 6, cursor: 'pointer', display: 'flex' }}
              >
                <CloseIcon sx={{ fontSize: 18 }} />
              </button>
            </div>

            <img
              src={activeLightbox.images[activeLightbox.index]}
              alt="lightbox preview"
              style={{ maxWidth: '85vw', maxHeight: '76vh', objectFit: 'contain', borderRadius: 8 }}
            />

            {activeLightbox.images.length > 1 && (
              <div style={{ display: 'flex', gap: 8 }}>
                {activeLightbox.images.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    alt={`thumb-${i}`}
                    onClick={() => setActiveLightbox((prev) => ({ ...prev, index: i }))}
                    style={{
                      width: 48,
                      height: 48,
                      objectFit: 'cover',
                      borderRadius: 6,
                      cursor: 'pointer',
                      border: i === activeLightbox.index ? '2px solid #3b82f6' : '1px solid rgba(255,255,255,0.3)',
                      opacity: i === activeLightbox.index ? 1 : 0.6,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewManagement;
