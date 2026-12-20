import React from 'react';
import { Box, Button, Typography } from '@mui/material';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerPrimaryButtonSx,
  customerTabularNumberSx,
} from '../../config/customerThemeTokens';

// Open hairline-divided list for viewing and managing jobsite delivery addresses without a card box
const SavedAddressesPanel = ({
  addresses = [],
  onOpenAddAddressModal,
  onOpenEditAddressModal,
  onSetDefaultAddress,
  onRequestDeleteAddress,
}) => {
  return (
    <Box>
      <Box
        sx={{
          px: 0,
          py: 2.5,
          borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 2,
        }}
      >
        <Box>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '1.05rem',
              color: CUSTOMER_COLORS.inkPrimary,
            }}
          >
            Saved Delivery Addresses
          </Typography>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.85rem',
              color: CUSTOMER_COLORS.inkMuted,
              mt: 0.3,
            }}
          >
            Manage destination sites and default delivery locations for your orders.
          </Typography>
        </Box>

        <Button
          variant="contained"
          onClick={onOpenAddAddressModal}
          sx={{
            ...customerPrimaryButtonSx,
            minHeight: 40,
            px: 2.5,
            flexShrink: 0,
            boxShadow: 'none',
            '&:hover': { bgcolor: CUSTOMER_COLORS.navyHover, boxShadow: 'none' },
          }}
        >
          Add New Address
        </Button>
      </Box>

      {addresses.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: { xs: 5, sm: 7 }, px: 0 }}>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '1rem',
              color: CUSTOMER_COLORS.inkPrimary,
              mb: 0.75,
            }}
          >
            No saved delivery addresses yet
          </Typography>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.86rem',
              color: CUSTOMER_COLORS.inkMuted,
              mb: 3,
              maxWidth: 400,
              mx: 'auto',
              lineHeight: 1.55,
            }}
          >
            Add your construction jobsite or residence to prefill checkout details and compute delivery fees faster.
          </Typography>
          <Button
            variant="contained"
            onClick={onOpenAddAddressModal}
            sx={{
              ...customerPrimaryButtonSx,
              minHeight: 40,
              boxShadow: 'none',
              '&:hover': { bgcolor: CUSTOMER_COLORS.navyHover, boxShadow: 'none' },
            }}
          >
            Add Your First Address
          </Button>
        </Box>
      ) : (
        <Box component="dl" sx={{ m: 0 }}>
          {addresses.map((addr, index) => {
            const isDefault = Boolean(addr.isDefault);
            const isLastRow = index === addresses.length - 1;

            return (
              <Box
                key={addr.id}
                sx={{
                  px: 0,
                  py: 2.5,
                  borderBottom: isLastRow ? 'none' : `1px solid ${CUSTOMER_COLORS.border}`,
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', md: '220px minmax(0, 1fr) auto' },
                  gap: { xs: 1.5, md: 3 },
                  alignItems: { xs: 'flex-start', md: 'center' },
                }}
              >
                {/* Left column: location role and mobile contact */}
                <Box component="dt" sx={{ m: 0 }}>
                  <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.85, mb: 0.4 }}>
                    <Box
                      component="span"
                      aria-hidden="true"
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        bgcolor: isDefault ? CUSTOMER_COLORS.success : '#94a3b8',
                        flexShrink: 0,
                      }}
                    />
                    <Typography
                      component="span"
                      sx={{
                        fontFamily: CUSTOMER_FONTS.heading,
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        color: isDefault ? CUSTOMER_COLORS.success : CUSTOMER_COLORS.inkBody,
                      }}
                    >
                      {isDefault ? 'Default Address' : `Saved Site #${index + 1}`}
                    </Typography>
                  </Box>

                  <Typography
                    sx={{
                      ...customerTabularNumberSx,
                      fontFamily: CUSTOMER_FONTS.body,
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: CUSTOMER_COLORS.inkMuted,
                    }}
                  >
                    {addr.contactNumber}
                  </Typography>
                </Box>

                {/* Middle column: full street and locality */}
                <Box component="dd" sx={{ m: 0, minWidth: 0 }}>
                  <Typography
                    sx={{
                      fontFamily: CUSTOMER_FONTS.body,
                      fontSize: '0.92rem',
                      fontWeight: 700,
                      color: CUSTOMER_COLORS.inkPrimary,
                      lineHeight: 1.4,
                    }}
                  >
                    {addr.address}
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: CUSTOMER_FONTS.body,
                      fontSize: '0.84rem',
                      color: CUSTOMER_COLORS.inkMuted,
                      mt: 0.25,
                    }}
                  >
                    {addr.city}, {addr.province} {addr.zipCode}
                  </Typography>
                </Box>

                {/* Right column: clean inline text actions */}
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    flexWrap: 'wrap',
                    justifyContent: { xs: 'flex-start', md: 'flex-end' },
                    flexShrink: 0,
                  }}
                >
                  {!isDefault && (
                    <>
                      <Button
                        size="small"
                        variant="text"
                        onClick={() => onSetDefaultAddress(addr.id)}
                        sx={{
                          p: 0,
                          minWidth: 'auto',
                          textTransform: 'none',
                          fontFamily: CUSTOMER_FONTS.heading,
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          color: CUSTOMER_COLORS.navy,
                          textDecoration: 'none',
                          '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navyHover, textDecoration: 'none' },
                        }}
                      >
                        Set as Default
                      </Button>
                      <Box component="span" aria-hidden="true" sx={{ color: CUSTOMER_COLORS.borderStrong }}>
                        |
                      </Box>
                    </>
                  )}

                  <Button
                    size="small"
                    variant="text"
                    onClick={() => onOpenEditAddressModal(addr)}
                    sx={{
                      p: 0,
                      minWidth: 'auto',
                      textTransform: 'none',
                      fontFamily: CUSTOMER_FONTS.heading,
                      fontWeight: 700,
                      fontSize: '0.8rem',
                      color: CUSTOMER_COLORS.inkBody,
                      textDecoration: 'none',
                      '&:hover': { bgcolor: 'transparent', color: CUSTOMER_COLORS.navy, textDecoration: 'none' },
                    }}
                  >
                    Edit Address
                  </Button>

                  {!isDefault && (
                    <>
                      <Box component="span" aria-hidden="true" sx={{ color: CUSTOMER_COLORS.borderStrong }}>
                        |
                      </Box>
                      <Button
                        size="small"
                        variant="text"
                        onClick={() => onRequestDeleteAddress(addr.id)}
                        sx={{
                          p: 0,
                          minWidth: 'auto',
                          textTransform: 'none',
                          fontFamily: CUSTOMER_FONTS.heading,
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          color: CUSTOMER_COLORS.dangerText,
                          textDecoration: 'none',
                          '&:hover': { bgcolor: 'transparent', color: '#991b1b', textDecoration: 'none' },
                        }}
                      >
                        Remove Address
                      </Button>
                    </>
                  )}
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default SavedAddressesPanel;
