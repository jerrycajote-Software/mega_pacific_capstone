import React from 'react';
import { Box, Skeleton, TableCell, TableRow } from '@mui/material';

// Shared wave shimmer skeleton that adapts automatically to light and dark themes
export const AppSkeleton = ({
  variant = 'rounded',
  width,
  height,
  dark = false,
  sx = {},
  ...props
}) => {
  const baseColor = dark ? '#1e293b' : 'var(--skeleton-base, #e2e8f0)';
  const highlightColor = dark
    ? 'rgba(148, 163, 184, 0.16)'
    : 'var(--skeleton-highlight, rgba(255, 255, 255, 0.65))';

  return (
    <Skeleton
      animation="wave"
      variant={variant}
      width={width}
      height={height}
      sx={{
        bgcolor: baseColor,
        borderRadius: variant === 'circular' ? '50%' : variant === 'text' ? '4px' : '8px',
        '&::after': {
          background: `linear-gradient(90deg, transparent, ${highlightColor}, transparent)`,
        },
        ...sx,
      }}
      {...props}
    />
  );
};

// Full-screen skeleton shown while checking login session or lazy-loading portal routes
export const RouteGuardSkeleton = ({ dark = false, label = 'Loading...' }) => (
  <Box
    role="status"
    aria-label={label}
    sx={{
      minHeight: '100vh',
      bgcolor: dark ? '#0b1120' : '#ffffff',
      display: 'flex',
      flexDirection: 'column',
    }}
  >
    <Box
      sx={{
        height: 64,
        borderBottom: dark ? '1px solid #1e293b' : '1px solid #e2e8f0',
        px: { xs: 2, sm: 4, lg: '80px' },
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <AppSkeleton dark={dark} width={156} height={22} />
      <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
        <AppSkeleton dark={dark} width={96} height={18} sx={{ display: { xs: 'none', sm: 'block' } }} />
        <AppSkeleton dark={dark} variant="circular" width={32} height={32} />
      </Box>
    </Box>
    <Box sx={{ maxWidth: 1200, width: '100%', mx: 'auto', px: { xs: 2, sm: 4 }, py: 5 }}>
      <AppSkeleton dark={dark} width={260} height={32} sx={{ mb: 1.25 }} />
      <AppSkeleton dark={dark} width="45%" height={16} sx={{ mb: 4, maxWidth: 420 }} />
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 4,
        }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <AppSkeleton key={idx} dark={dark} height={88} />
        ))}
      </Box>
      <AppSkeleton dark={dark} height={260} />
    </Box>
  </Box>
);

// Shared skeleton for Sales, Finance, Logistics, Owner, and Admin overview dashboards
export const ErpDashboardSkeleton = ({ label = 'Loading dashboard...' }) => (
  <Box role="status" aria-label={label} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Box>
        <AppSkeleton width={220} height={28} sx={{ mb: 0.75 }} />
        <AppSkeleton width={320} height={14} sx={{ maxWidth: '80vw' }} />
      </Box>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <AppSkeleton width={110} height={36} />
        <AppSkeleton width={130} height={36} />
      </Box>
    </Box>

    <Box
      className="erp-kpi-strip"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
      }}
    >
      {[0, 1, 2, 3].map((idx) => (
        <Box
          key={idx}
          sx={{
            p: 2.25,
            borderRight: { lg: idx < 3 ? '1px solid var(--erp-border, var(--border-light))' : 'none' },
            borderBottom: { xs: idx < 3 ? '1px solid var(--erp-border, var(--border-light))' : 'none', lg: 'none' },
          }}
        >
          <AppSkeleton width="52%" height={13} sx={{ mb: 1.25 }} />
          <AppSkeleton width="68%" height={28} sx={{ mb: 1 }} />
          <AppSkeleton width="44%" height={12} />
        </Box>
      ))}
    </Box>

    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.7fr) minmax(0, 1fr)' },
        gap: 4,
      }}
    >
      <Box className="erp-section" sx={{ py: 1 }}>
        <AppSkeleton width={180} height={18} sx={{ mb: 2 }} />
        <AppSkeleton height={240} />
      </Box>
      <Box className="erp-section" sx={{ py: 1, display: 'flex', flexDirection: 'column', gap: 1.75 }}>
        <AppSkeleton width={150} height={18} />
        {[0, 1, 2, 3, 4].map((idx) => (
          <Box key={idx} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
            <AppSkeleton width="58%" height={14} />
            <AppSkeleton width="22%" height={14} />
          </Box>
        ))}
      </Box>
    </Box>

    <Box className="erp-section" sx={{ pt: 2.5, borderTop: '1px solid var(--erp-border, var(--border-light))' }}>
      <AppSkeleton width={190} height={18} sx={{ mb: 2 }} />
      <ErpTableRowsSkeleton rows={5} columns={5} />
    </Box>
  </Box>
);

// Reusable row shimmer block for plain div/table containers
export const ErpTableRowsSkeleton = ({ rows = 6, columns = 5 }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
    {Array.from({ length: rows }).map((_, rowIdx) => (
      <Box
        key={rowIdx}
        sx={{
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          gap: 2,
          py: 1.75,
          borderBottom: rowIdx === rows - 1 ? 'none' : '1px solid var(--erp-border, var(--border-light))',
          alignItems: 'center',
        }}
      >
        {Array.from({ length: columns }).map((__, colIdx) => (
          <AppSkeleton
            key={colIdx}
            height={14}
            width={colIdx === 0 ? '72%' : colIdx === columns - 1 ? '55%' : '82%'}
          />
        ))}
      </Box>
    ))}
  </Box>
);

// MUI TableRow skeleton used directly inside <TableBody>
export const ErpMuiTableRowsSkeleton = ({ rows = 6, columns = 8 }) => (
  <>
    {Array.from({ length: rows }).map((_, rowIdx) => (
      <TableRow key={rowIdx}>
        {Array.from({ length: columns }).map((__, colIdx) => (
          <TableCell key={colIdx} sx={{ py: 1.75 }}>
            <AppSkeleton height={14} width={colIdx === 0 ? '70%' : colIdx === columns - 1 ? '56px' : '80%'} />
          </TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

// Full page skeleton for ERP management views with header, tabs/filters, and table
export const ErpPageTableSkeleton = ({
  rows = 7,
  columns = 5,
  showKpis = false,
  label = 'Loading records...',
}) => (
  <Box role="status" aria-label={label} sx={{ display: 'flex', flexDirection: 'column', gap: 2.25 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Box>
        <AppSkeleton width={230} height={26} sx={{ mb: 0.75 }} />
        <AppSkeleton width={320} height={14} sx={{ maxWidth: '80vw' }} />
      </Box>
      <AppSkeleton width={140} height={38} />
    </Box>

    {showKpis && (
      <Box
        className="erp-kpi-strip"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
        }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <Box
            key={idx}
            sx={{
              py: 2,
              px: { xs: 0, sm: 2 },
              borderRight: { md: idx < 3 ? '1px solid var(--erp-border, var(--border-light))' : 'none' },
              borderBottom: { xs: idx < 3 ? '1px solid var(--erp-border, var(--border-light))' : 'none', md: 'none' },
            }}
          >
            <AppSkeleton width="55%" height={12} sx={{ mb: 1 }} />
            <AppSkeleton width="42%" height={24} />
          </Box>
        ))}
      </Box>
    )}

    <Box className="erp-section" sx={{ py: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, mb: 2, flexWrap: 'wrap' }}>
        <Box sx={{ display: 'flex', gap: 1.25 }}>
          <AppSkeleton width={88} height={32} />
          <AppSkeleton width={104} height={32} />
          <AppSkeleton width={92} height={32} />
        </Box>
        <AppSkeleton width={220} height={34} />
      </Box>
      <ErpTableRowsSkeleton rows={rows} columns={columns} />
    </Box>
  </Box>
);

// Split skeleton for reports, targets, quotas, and review management pages
export const ErpDetailSplitSkeleton = ({ label = 'Loading report...' }) => (
  <Box role="status" aria-label={label} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <Box>
        <AppSkeleton width={240} height={28} sx={{ mb: 0.75 }} />
        <AppSkeleton width={310} height={14} sx={{ maxWidth: '80vw' }} />
      </Box>
      <AppSkeleton width={132} height={38} />
    </Box>

    <Box
      className="erp-kpi-strip"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
      }}
    >
      {[0, 1, 2].map((idx) => (
        <Box
          key={idx}
          sx={{
            py: 2.25,
            px: { xs: 0, md: 2.25 },
            borderRight: { md: idx < 2 ? '1px solid var(--erp-border, var(--border-light))' : 'none' },
            borderBottom: { xs: idx < 2 ? '1px solid var(--erp-border, var(--border-light))' : 'none', md: 'none' },
          }}
        >
          <AppSkeleton width="48%" height={13} sx={{ mb: 1.25 }} />
          <AppSkeleton width="62%" height={28} sx={{ mb: 0.75 }} />
          <AppSkeleton width="38%" height={12} />
        </Box>
      ))}
    </Box>

    <Box className="erp-section" sx={{ py: 1 }}>
      <AppSkeleton width={200} height={18} sx={{ mb: 2 }} />
      <AppSkeleton height={220} />
    </Box>
  </Box>
);

// Compact inline skeleton for settings panels, eligibility checks, and discount forms
export const InlineSettingsSkeleton = ({ rows = 3, label = 'Loading settings...' }) => (
  <Box role="status" aria-label={label} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, py: 1 }}>
    {Array.from({ length: rows }).map((_, idx) => (
      <Box key={idx} sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
        <AppSkeleton width={idx === 0 ? '42%' : '62%'} height={14} />
        <AppSkeleton width="100%" height={idx === rows - 1 ? 40 : 12} />
      </Box>
    ))}
  </Box>
);

// Sidebar list skeleton for support chat threads
export const ChatThreadListSkeleton = ({ rows = 6 }) => (
  <Box role="status" aria-label="Loading conversations..." sx={{ p: 1.5, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
    {Array.from({ length: rows }).map((_, idx) => (
      <Box key={idx} sx={{ display: 'flex', alignItems: 'center', gap: 1.25, p: 1 }}>
        <AppSkeleton variant="circular" width={36} height={36} sx={{ flexShrink: 0 }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <AppSkeleton width="62%" height={13} sx={{ mb: 0.75 }} />
          <AppSkeleton width="84%" height={11} />
        </Box>
      </Box>
    ))}
  </Box>
);

// Message bubble skeleton for customer and staff chat conversation panels
export const ChatMessagesSkeleton = () => (
  <Box
    role="status"
    aria-label="Loading conversation..."
    sx={{ flex: 1, p: 2.5, display: 'flex', flexDirection: 'column', gap: 2, justifyContent: 'center' }}
  >
    {[
      { align: 'flex-start', width: '58%', height: 42 },
      { align: 'flex-end', width: '48%', height: 36 },
      { align: 'flex-start', width: '66%', height: 52 },
      { align: 'flex-end', width: '42%', height: 36 },
    ].map((bubble, idx) => (
      <Box key={idx} sx={{ display: 'flex', justifyContent: bubble.align }}>
        <AppSkeleton width={bubble.width} height={bubble.height} sx={{ borderRadius: '12px' }} />
      </Box>
    ))}
  </Box>
);

// Dark-mode Mission Control skeleton for the Superadmin dashboard
export const SuperadminDashboardSkeleton = () => (
  <Box
    role="status"
    aria-label="Loading Superadmin dashboard..."
    sx={{ minHeight: '100vh', bgcolor: '#060913', p: { xs: 2, sm: 3.5 } }}
  >
    <Box sx={{ maxWidth: 1440, mx: 'auto', display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
        <Box>
          <AppSkeleton dark width={240} height={26} sx={{ mb: 0.75 }} />
          <AppSkeleton dark width={320} height={13} sx={{ maxWidth: '75vw' }} />
        </Box>
        <AppSkeleton dark width={112} height={36} />
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          gap: 2,
        }}
      >
        {[0, 1, 2, 3].map((idx) => (
          <AppSkeleton key={idx} dark height={108} sx={{ borderRadius: '12px' }} />
        ))}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' }, gap: 2 }}>
        <AppSkeleton dark height={320} sx={{ borderRadius: '12px' }} />
        <AppSkeleton dark height={320} sx={{ borderRadius: '12px' }} />
      </Box>
    </Box>
  </Box>
);
