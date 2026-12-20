import React from 'react';
import { Box } from '@mui/material';
import { AppSkeleton } from './AppSkeletons';
import { CUSTOMER_COLORS } from '../../config/customerThemeTokens';

// Open white canvas skeleton matching the card-free Customer Profile page
export const ProfilePageSkeleton = () => (
  <Box
    role="status"
    aria-label="Loading your profile..."
    sx={{ pb: 10, maxWidth: 1120, mx: 'auto', px: { xs: 1.5, sm: 2.5, md: 0 } }}
  >
    <Box sx={{ mb: 3 }}>
      <AppSkeleton width={160} height={34} sx={{ mb: 0.85 }} />
      <AppSkeleton width={320} height={15} sx={{ maxWidth: '85%' }} />
    </Box>

    <Box
      sx={{
        py: { xs: 2.5, sm: 3 },
        borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
        borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
        display: 'flex',
        flexDirection: { xs: 'column', sm: 'row' },
        justifyContent: 'space-between',
        alignItems: { xs: 'flex-start', sm: 'center' },
        gap: 2.5,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2.25, flex: 1 }}>
        <AppSkeleton variant="circular" width={68} height={68} sx={{ flexShrink: 0 }} />
        <Box sx={{ flex: 1, maxWidth: 340 }}>
          <AppSkeleton width="62%" height={22} sx={{ mb: 0.75 }} />
          <AppSkeleton width="78%" height={14} sx={{ mb: 0.75 }} />
          <AppSkeleton width="55%" height={13} />
        </Box>
      </Box>
      <AppSkeleton width={168} height={36} />
    </Box>

    <Box
      sx={{
        display: 'flex',
        gap: 3.5,
        py: 1.75,
        borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
      }}
    >
      <AppSkeleton width={145} height={18} />
      <AppSkeleton width={128} height={18} />
    </Box>

    <Box
      sx={{
        py: 2.5,
        borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 2,
      }}
    >
      <Box>
        <AppSkeleton width={210} height={20} sx={{ mb: 0.75 }} />
        <AppSkeleton width={290} height={14} sx={{ maxWidth: '72vw' }} />
      </Box>
      <AppSkeleton width={142} height={40} />
    </Box>

    {[0, 1, 2].map((idx) => (
      <Box
        key={idx}
        sx={{
          py: 2.5,
          borderBottom: idx === 2 ? 'none' : `1px solid ${CUSTOMER_COLORS.border}`,
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '220px minmax(0, 1fr) 180px' },
          gap: { xs: 1.5, md: 3 },
          alignItems: 'center',
        }}
      >
        <Box>
          <AppSkeleton width="60%" height={14} sx={{ mb: 0.75 }} />
          <AppSkeleton width="50%" height={13} />
        </Box>
        <Box>
          <AppSkeleton width="78%" height={16} sx={{ mb: 0.75 }} />
          <AppSkeleton width="46%" height={13} />
        </Box>
        <Box sx={{ display: 'flex', justifyContent: { xs: 'flex-start', md: 'flex-end' }, gap: 1.5 }}>
          <AppSkeleton width={82} height={14} />
          <AppSkeleton width={68} height={14} />
        </Box>
      </Box>
    ))}
  </Box>
);

// Responsive card shimmer grid reused by the product catalog and Add Product modal
export const CatalogGridSkeleton = ({ count = 8, columns }) => (
  <Box
    role="status"
    aria-label="Loading catalog products..."
    sx={{
      display: 'grid',
      gridTemplateColumns: columns || {
        xs: 'repeat(1, minmax(0, 1fr))',
        sm: 'repeat(2, minmax(0, 1fr))',
        lg: 'repeat(4, minmax(0, 1fr))',
      },
      gap: 2.5,
      width: '100%',
    }}
  >
    {Array.from({ length: count }).map((_, idx) => (
      <Box
        key={idx}
        sx={{
          border: `1px solid ${CUSTOMER_COLORS.border}`,
          borderRadius: '12px',
          overflow: 'hidden',
          bgcolor: '#ffffff',
        }}
      >
        <AppSkeleton variant="rectangular" height={176} sx={{ borderRadius: 0 }} />
        <Box sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1.1 }}>
          <AppSkeleton width="40%" height={12} />
          <AppSkeleton width="82%" height={18} />
          <AppSkeleton width="58%" height={14} />
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 0.75 }}>
            <AppSkeleton width="38%" height={20} />
            <AppSkeleton width={92} height={34} />
          </Box>
        </Box>
      </Box>
    ))}
  </Box>
);

// Card-free editorial skeleton matching the Product Details page layout
export const ProductDetailsSkeleton = () => (
  <Box
    role="status"
    aria-label="Loading product specifications..."
    sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 1, sm: 2 }, py: 3 }}
  >
    <AppSkeleton width={220} height={14} sx={{ mb: 3 }} />
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.05fr) minmax(0, 1fr)' },
        gap: { xs: 3, md: 5 },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <AppSkeleton height={380} sx={{ borderRadius: '10px' }} />
        <Box sx={{ display: 'flex', gap: 1.25 }}>
          {[0, 1, 2, 3].map((idx) => (
            <AppSkeleton key={idx} width={68} height={68} />
          ))}
        </Box>
      </Box>

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <AppSkeleton width="72%" height={34} />
        <AppSkeleton width="38%" height={26} />
        <AppSkeleton width="90%" height={14} />
        <AppSkeleton width="66%" height={14} />
        <Box sx={{ py: 2, borderTop: `1px solid ${CUSTOMER_COLORS.border}`, borderBottom: `1px solid ${CUSTOMER_COLORS.border}` }}>
          <AppSkeleton width={120} height={14} sx={{ mb: 1.25 }} />
          <Box sx={{ display: 'flex', gap: 1.25 }}>
            {[0, 1, 2, 3, 4].map((idx) => (
              <AppSkeleton key={idx} variant="circular" width={34} height={34} />
            ))}
          </Box>
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
          <AppSkeleton height={44} />
          <AppSkeleton height={44} />
        </Box>
        <AppSkeleton height={48} />
      </Box>
    </Box>
  </Box>
);

// Two-column skeleton matching the Checkout forms and sticky summary panel
export const CheckoutPageSkeleton = () => (
  <Box
    role="status"
    aria-label="Loading your checkout..."
    sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 1.5, sm: 2.5 }, py: 3 }}
  >
    <AppSkeleton width={210} height={32} sx={{ mb: 0.75 }} />
    <AppSkeleton width={320} height={14} sx={{ mb: 3, maxWidth: '80%' }} />
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.4fr) minmax(320px, 0.9fr)' },
        gap: 3,
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <AppSkeleton height={180} sx={{ borderRadius: '10px' }} />
        <AppSkeleton height={160} sx={{ borderRadius: '10px' }} />
        <AppSkeleton height={120} sx={{ borderRadius: '10px' }} />
      </Box>
      <AppSkeleton height={360} sx={{ borderRadius: '10px' }} />
    </Box>
  </Box>
);

// Flat ledger skeleton matching the Customer Orders history table
export const OrdersLedgerSkeleton = () => (
  <Box role="status" aria-label="Loading your orders..." sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 1.5, sm: 2.5 }, py: 3 }}>
    <AppSkeleton width={170} height={32} sx={{ mb: 0.75 }} />
    <AppSkeleton width={290} height={14} sx={{ mb: 3 }} />
    <Box sx={{ border: `1px solid ${CUSTOMER_COLORS.border}`, borderRadius: '10px', p: 2.5, bgcolor: '#ffffff' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 2.5, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {[80, 92, 108, 84].map((w, idx) => (
            <AppSkeleton key={idx} width={w} height={18} />
          ))}
        </Box>
        <AppSkeleton width={220} height={36} />
      </Box>
      {[0, 1, 2, 3, 4].map((idx) => (
        <Box
          key={idx}
          sx={{
            py: 2,
            borderTop: `1px solid ${CUSTOMER_COLORS.border}`,
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '140px minmax(0, 1fr) 150px 120px 110px' },
            gap: 2,
            alignItems: 'center',
          }}
        >
          <AppSkeleton width="78%" height={15} />
          <AppSkeleton width="70%" height={15} />
          <AppSkeleton width="66%" height={14} />
          <AppSkeleton width="72%" height={20} />
          <AppSkeleton width="64%" height={15} />
        </Box>
      ))}
    </Box>
  </Box>
);

// Unified document skeleton matching Order Details and billing summary rail
export const OrderDetailsSkeleton = () => (
  <Box role="status" aria-label="Loading order details..." sx={{ maxWidth: 1200, mx: 'auto', px: { xs: 1.5, sm: 2.5 }, py: 3 }}>
    <AppSkeleton width={160} height={14} sx={{ mb: 2.5 }} />
    <Box sx={{ border: `1px solid ${CUSTOMER_COLORS.border}`, borderRadius: '10px', overflow: 'hidden', bgcolor: '#ffffff' }}>
      <Box sx={{ p: 3, borderBottom: `1px solid ${CUSTOMER_COLORS.border}`, display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}>
        <Box>
          <AppSkeleton width={220} height={26} sx={{ mb: 0.75 }} />
          <AppSkeleton width={320} height={14} sx={{ maxWidth: '75vw' }} />
        </Box>
        <AppSkeleton width={132} height={28} />
      </Box>
      <Box sx={{ px: 3, py: 2.25, borderBottom: `1px solid ${CUSTOMER_COLORS.border}` }}>
        <AppSkeleton height={10} sx={{ mb: 1.25 }} />
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 2 }}>
          {[0, 1, 2, 3].map((idx) => (
            <AppSkeleton key={idx} width="72%" height={13} />
          ))}
        </Box>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 360px' } }}>
        <Box sx={{ p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {[0, 1, 2].map((idx) => (
            <Box key={idx} sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <AppSkeleton width={56} height={56} />
              <Box sx={{ flex: 1 }}>
                <AppSkeleton width="58%" height={15} sx={{ mb: 0.75 }} />
                <AppSkeleton width="42%" height={13} />
              </Box>
              <AppSkeleton width={82} height={16} />
            </Box>
          ))}
        </Box>
        <Box sx={{ p: 3, bgcolor: '#f8fafc', borderLeft: { lg: `1px solid ${CUSTOMER_COLORS.border}` }, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <AppSkeleton width={140} height={20} sx={{ mb: 1 }} />
          {[0, 1, 2, 3].map((idx) => (
            <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <AppSkeleton width="44%" height={14} />
              <AppSkeleton width="28%" height={14} />
            </Box>
          ))}
          <AppSkeleton height={44} sx={{ mt: 2 }} />
        </Box>
      </Box>
    </Box>
  </Box>
);

// Compact hairline review list skeleton for ProductDetails
export const ReviewsListSkeleton = ({ rows = 3 }) => (
  <Box role="status" aria-label="Loading product reviews..." sx={{ display: 'flex', flexDirection: 'column' }}>
    {Array.from({ length: rows }).map((_, idx) => (
      <Box key={idx} sx={{ py: 2, borderBottom: idx === rows - 1 ? 'none' : `1px solid ${CUSTOMER_COLORS.border}` }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <AppSkeleton width={130} height={14} />
          <AppSkeleton width={80} height={13} />
        </Box>
        <AppSkeleton width="88%" height={13} sx={{ mb: 0.75 }} />
        <AppSkeleton width="64%" height={13} />
      </Box>
    ))}
  </Box>
);

// Minimal skeleton preview shown while initializing the 3D Roof Customizer viewport
export const StudioLoadingSkeleton = ({ dark = false, message = 'Preparing 3D Customization...' }) => (
  <Box
    role="status"
    aria-label={message}
    sx={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 2,
      p: 3,
      bgcolor: dark ? '#0b1120' : '#f8fafc',
    }}
  >
    <AppSkeleton dark={dark} width="100%" height={220} sx={{ maxWidth: 420, borderRadius: '12px' }} />
    <AppSkeleton dark={dark} width={220} height={16} />
    <AppSkeleton dark={dark} width={160} height={12} />
  </Box>
);

// Modal placeholder skeleton for PayMongo QR code and PayPal button initialization
export const PaymentModalSkeleton = ({ variant = 'buttons', message = 'Loading payment options...' }) => (
  <Box
    role="status"
    aria-label={message}
    sx={{ py: 3, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1.75, width: '100%' }}
  >
    {variant === 'qr' ? (
      <>
        <AppSkeleton width={210} height={210} sx={{ borderRadius: '12px' }} />
        <AppSkeleton width={220} height={14} />
      </>
    ) : (
      <>
        <AppSkeleton width="100%" height={44} sx={{ maxWidth: 320 }} />
        <AppSkeleton width="100%" height={44} sx={{ maxWidth: 320 }} />
        <AppSkeleton width={200} height={12} />
      </>
    )}
  </Box>
);
