import React from 'react';
import { Box, Paper, Typography, Stack } from '@mui/material';

// Renders a single numbered section card for Terms & Conditions or Data Privacy Policy
const PolicySectionCard = ({ section }) => {
  if (!section) return null;

  const isWarningCallout = section.callout?.tone === 'warning';

  return (
    <Paper
      id={section.id}
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3.5 },
        borderRadius: '12px',
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        boxShadow: 'none',
        scrollMarginTop: '96px'
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2, mb: 2 }}>
        <Box
          sx={{
            minWidth: 36,
            height: 36,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: (theme) =>
              theme.palette.mode === 'dark' ? 'rgba(30, 58, 138, 0.3)' : 'rgba(30, 58, 138, 0.08)',
            color: (theme) => (theme.palette.mode === 'dark' ? '#93c5fd' : '#1e3a8a'),
            fontWeight: 800,
            fontSize: '0.85rem',
            flexShrink: 0,
            mt: 0.25
          }}
        >
          {section.number}
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h6"
            sx={{
              fontFamily: '"Montserrat", sans-serif',
              fontWeight: 800,
              fontSize: { xs: '1.05rem', sm: '1.15rem' },
              color: 'text.primary',
              lineHeight: 1.3
            }}
          >
            {section.title}
          </Typography>
          {section.summary && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
              {section.summary}
            </Typography>
          )}
        </Box>
      </Box>

      {section.callout && (
        <Box
          sx={{
            p: 2,
            mb: 2.25,
            borderRadius: '8px',
            border: '1px solid',
            borderColor: (theme) => {
              if (isWarningCallout) {
                return theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.35)' : '#fde68a';
              }
              return theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.35)' : '#bfdbfe';
            },
            bgcolor: (theme) => {
              if (isWarningCallout) {
                return theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.1)' : '#fffbeb';
              }
              return theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.1)' : '#eff6ff';
            }
          }}
        >
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 800,
              color: (theme) => {
                if (isWarningCallout) {
                  return theme.palette.mode === 'dark' ? '#fcd34d' : '#92400e';
                }
                return theme.palette.mode === 'dark' ? '#93c5fd' : '#1e40af';
              },
              mb: 0.5
            }}
          >
            {section.callout.title}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: (theme) => {
                if (isWarningCallout) {
                  return theme.palette.mode === 'dark' ? '#fde68a' : '#78350f';
                }
                return theme.palette.mode === 'dark' ? '#dbeafe' : '#1e3a8a';
              },
              lineHeight: 1.6
            }}
          >
            {section.callout.description}
          </Typography>
        </Box>
      )}

      <Stack spacing={1.5}>
        {(section.paragraphs ?? []).map((paragraph, index) => (
          <Typography
            key={`${section.id}-p-${index}`}
            variant="body2"
            color="text.primary"
            sx={{ lineHeight: 1.75, fontSize: '0.92rem' }}
          >
            {paragraph}
          </Typography>
        ))}

        {(section.bullets ?? []).length > 0 && (
          <Box
            component="ul"
            sx={{
              m: 0,
              pl: 2.5,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.1
            }}
          >
            {(section.bullets ?? []).map((bullet, index) => (
              <Box
                component="li"
                key={`${section.id}-b-${index}`}
                sx={{
                  color: 'text.secondary',
                  fontSize: '0.9rem',
                  lineHeight: 1.65,
                  '&::marker': {
                    color: (theme) => (theme.palette.mode === 'dark' ? '#60a5fa' : '#1e3a8a')
                  }
                }}
              >
                <Typography component="span" variant="body2" color="text.primary" sx={{ lineHeight: 1.65, fontSize: '0.9rem' }}>
                  {bullet}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Stack>
    </Paper>
  );
};

export default PolicySectionCard;
