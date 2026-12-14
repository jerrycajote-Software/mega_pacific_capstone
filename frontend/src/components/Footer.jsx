import React from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Link, Stack, Typography } from '@mui/material';
import { openCustomerSupport } from '../utils/supportEvents';

const QUICK_LINKS = [
  { label: 'Home', to: '/dashboard' },
  { label: 'All Products', to: '/products' },
  { label: '3D Roof Customizer', to: '/3d-customization' },
  { label: 'My Account', to: '/profile' },
  { label: 'Order History', to: '/orders' },
];

const LEGAL_LINKS = [
  { label: 'Terms & Conditions', to: '/terms' },
  { label: 'Privacy Policy', to: '/privacy' },
];

// Dark architectural slate footer matching the approved Figma Customer Home Page close
const Footer = () => {
  const handleOpenFooterSupport = () => {
    openCustomerSupport();
  };

  return (
    <Box
      component="footer"
      sx={{
        bgcolor: '#0f172a',
        color: '#cbd5e1',
        px: { xs: 2.5, sm: 4, lg: '80px' },
        pt: { xs: 6, md: '56px' },
        pb: { xs: 11, md: '36px' },
        mt: 'auto',
      }}
    >
      <Box sx={{ maxWidth: 1280, mx: 'auto' }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, minmax(0, 1fr))',
              lg: 'minmax(0, 340px) minmax(0, 300px) minmax(0, 200px) minmax(0, 280px)',
            },
            justifyContent: 'space-between',
            gap: { xs: 4, md: '40px' },
          }}
        >
          {/* Brand Summary */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  fontFamily: '"Montserrat", sans-serif',
                  fontWeight: 900,
                  fontSize: '22px',
                  letterSpacing: '0.8px',
                  lineHeight: 1,
                }}
              >
                <Box component="span" sx={{ color: '#60a5fa' }}>
                  MEGA
                </Box>
                <Box component="span" sx={{ color: '#ffffff' }}>
                  PACIFIC
                </Box>
              </Box>
              <Typography
                sx={{
                  color: '#94a3b8',
                  fontSize: '9px',
                  fontWeight: 700,
                  letterSpacing: '1.9px',
                  fontFamily: '"Montserrat", sans-serif',
                  lineHeight: 1,
                }}
              >
                METAL AND STEEL CORP
              </Typography>
            </Box>

            <Typography
              sx={{
                fontFamily: '"Inter", sans-serif',
                fontSize: '13px',
                lineHeight: '21px',
                color: '#cbd5e1',
                maxWidth: 340,
              }}
            >
              Custom-cut metal roofing systems, construction steel accessories, and 3D roof visualization serving homeowners and contractors since 1998.
            </Typography>
          </Box>

          {/* Contact & Store Pick-Up */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Typography
              sx={{
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 700,
                fontSize: '14px',
                color: '#ffffff',
              }}
            >
              Contact &amp; Store Pick-Up
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', lineHeight: '20px', color: '#cbd5e1' }}>
              #379 Aguinaldo Highway, Anabu 1-C, Imus City, Cavite
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', lineHeight: '20px', color: '#cbd5e1' }}>
              Landline: (046) 416 9217
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', lineHeight: '20px', color: '#cbd5e1' }}>
              Mobile: 0917 277 7727
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', lineHeight: '20px', color: '#cbd5e1' }}>
              Email: megapacificmetal@gmail.com
            </Typography>
          </Box>

          {/* Quick Links */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <Typography
              sx={{
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 700,
                fontSize: '14px',
                color: '#ffffff',
              }}
            >
              Quick Links
            </Typography>
            <Stack spacing="10px" alignItems="flex-start">
              {QUICK_LINKS.map((item) => (
                <Link
                  key={item.to}
                  component={RouterLink}
                  to={item.to}
                  sx={{
                    fontFamily: '"Inter", sans-serif',
                    fontSize: '13px',
                    lineHeight: '20px',
                    color: '#cbd5e1',
                    textDecoration: 'none',
                    transition: 'color 0.18s ease',
                    '&:hover': { color: '#93c5fd' },
                  }}
                >
                  {item.label}
                </Link>
              ))}
              <Box
                component="button"
                type="button"
                onClick={handleOpenFooterSupport}
                sx={{
                  border: 'none',
                  bgcolor: 'transparent',
                  p: 0,
                  cursor: 'pointer',
                  fontFamily: '"Inter", sans-serif',
                  fontSize: '13px',
                  lineHeight: '20px',
                  color: '#cbd5e1',
                  textAlign: 'left',
                  transition: 'color 0.18s ease',
                  '&:hover': { color: '#93c5fd' },
                }}
              >
                Customer Support
              </Box>
              {LEGAL_LINKS.map((item) => (
                <Link
                  key={item.to}
                  component={RouterLink}
                  to={item.to}
                  sx={{
                    fontFamily: '"Inter", sans-serif',
                    fontSize: '13px',
                    lineHeight: '20px',
                    color: '#cbd5e1',
                    textDecoration: 'none',
                    transition: 'color 0.18s ease',
                    '&:hover': { color: '#93c5fd' },
                  }}
                >
                  {item.label}
                </Link>
              ))}
            </Stack>
          </Box>

          {/* Payment Methods */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <Typography
              sx={{
                fontFamily: '"Montserrat", sans-serif',
                fontWeight: 700,
                fontSize: '14px',
                color: '#ffffff',
              }}
            >
              Payment Methods
            </Typography>

            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                pl: '12px',
                pr: '14px',
                py: '8px',
                borderRadius: '8px',
                bgcolor: '#1e293b',
                border: '1px solid #334155',
                width: 'fit-content',
              }}
            >
              <Box
                sx={{
                  px: '8px',
                  py: '4px',
                  borderRadius: '6px',
                  bgcolor: '#003087',
                }}
              >
                <Typography
                  sx={{
                    fontFamily: '"Montserrat", sans-serif',
                    fontWeight: 900,
                    fontSize: '11px',
                    lineHeight: 1.2,
                    color: '#ffffff',
                  }}
                >
                  PayPal
                </Typography>
              </Box>
              <Typography
                sx={{
                  fontFamily: '"Inter", sans-serif',
                  fontWeight: 600,
                  fontSize: '13px',
                  color: '#ffffff',
                }}
              >
                PayPal &amp; Card Checkout
              </Typography>
            </Box>

            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', lineHeight: '20px', color: '#cbd5e1' }}>
              Supports PayPal Wallet plus Visa &amp; Mastercard Debit or Credit Cards.
            </Typography>
            <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '13px', lineHeight: '20px', color: '#cbd5e1' }}>
              50% downpayment option available for custom-cut roofing orders.
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            mt: '40px',
            pt: '24px',
            borderTop: '1px solid #334155',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'flex-start', sm: 'center' },
            justifyContent: 'space-between',
            gap: 1.5,
          }}
        >
          <Typography sx={{ fontFamily: '"Inter", sans-serif', fontSize: '12px', color: '#94a3b8' }}>
            © {new Date().getFullYear()} Mega Pacific Metal and Steel Corporation. All rights reserved.
          </Typography>
          <Typography sx={{ fontFamily: '"Inter", sans-serif', fontWeight: 500, fontSize: '12px', color: '#94a3b8' }}>
            Anabu 1-C, Imus City, Cavite
          </Typography>
        </Box>
      </Box>
    </Box>
  );
};

export default Footer;
