import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CUSTOMER_COLORS,
  CUSTOMER_FONTS,
  customerPrimaryButtonSx,
  customerSecondaryButtonSx,
  customerSurfaceCardSx,
  customerTabularNumberSx,
} from '../../config/customerThemeTokens';

// Panel for viewing, adding, editing, and setting default jobsite delivery addresses
const SavedAddressesPanel = ({
  addresses = [],
  onOpenAddAddressModal,
  onOpenEditAddressModal,
  onSetDefaultAddress,
  onRequestDeleteAddress,
}) => {
  const isSingleAddress = addresses.length === 1;

  return (
    <Paper
      elevation={0}
      sx={{
        ...customerSurfaceCardSx,
        p: { xs: 2.5, sm: 3.5 },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
          gap: 2,
          mb: 3,
          pb: 2.5,
          borderBottom: `1px solid ${CUSTOMER_COLORS.border}`,
        }}
      >
        <Box>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '1.1rem',
              color: CUSTOMER_COLORS.inkPrimary,
            }}
          >
            Saved Delivery Addresses
          </Typography>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.875rem',
              color: CUSTOMER_COLORS.inkMuted,
              mt: 0.35,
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
            minHeight: 42,
            px: 2.5,
            flexShrink: 0,
          }}
        >
          Add New Address
        </Button>
      </Box>

      {addresses.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: { xs: 5, sm: 7 }, px: 2 }}>
          <Box
            sx={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              bgcolor: CUSTOMER_COLORS.surfaceMuted,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              mx: 'auto',
              mb: 2,
            }}
          >
            <i className="fi fi-rr-marker" style={{ fontSize: 22, color: CUSTOMER_COLORS.inkMuted }} />
          </Box>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.heading,
              fontWeight: 800,
              fontSize: '1.05rem',
              color: CUSTOMER_COLORS.inkPrimary,
              mb: 0.75,
            }}
          >
            No saved addresses yet
          </Typography>
          <Typography
            sx={{
              fontFamily: CUSTOMER_FONTS.body,
              fontSize: '0.875rem',
              color: CUSTOMER_COLORS.inkMuted,
              mb: 3,
              maxWidth: 380,
              mx: 'auto',
              lineHeight: 1.55,
            }}
          >
            Add your primary construction jobsite or residence to speed up checkout calculations and delivery estimates.
          </Typography>
          <Button
            variant="contained"
            onClick={onOpenAddAddressModal}
            sx={{ ...customerPrimaryButtonSx, minHeight: 42 }}
          >
            Add Your First Address
          </Button>
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: isSingleAddress
              ? '1fr'
              : { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' },
            gap: 2.25,
          }}
        >
          {addresses.map((addr) => {
            const isDefault = Boolean(addr.isDefault);

            return (
              <Card
                key={addr.id}
                elevation={0}
                sx={{
                  borderRadius: '12px',
                  border: '1px solid',
                  borderColor: isDefault ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.border,
                  bgcolor: isDefault ? '#f8fbff' : CUSTOMER_COLORS.surface,
                  boxShadow: 'none',
                  display: 'flex',
                  flexDirection: isSingleAddress ? { xs: 'column', sm: 'row' } : 'column',
                  justifyContent: 'space-between',
                  alignItems: isSingleAddress ? { xs: 'stretch', sm: 'center' } : 'stretch',
                  transition: 'border-color 0.2s ease',
                  '&:hover': {
                    borderColor: CUSTOMER_COLORS.navy,
                  },
                }}
              >
                <CardContent
                  sx={{
                    p: { xs: 2.25, sm: 2.75 },
                    flexGrow: 1,
                    '&:last-child': { pb: isSingleAddress ? { xs: 2, sm: 2.75 } : 2.25 },
                  }}
                >
                  <Box
                    sx={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: 1.25,
                      mb: 1.5,
                    }}
                  >
                    <Chip
                      label={isDefault ? 'Default Delivery Address' : 'Alternative Site'}
                      size="small"
                      sx={{
                        fontFamily: CUSTOMER_FONTS.body,
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        borderRadius: '6px',
                        bgcolor: isDefault ? CUSTOMER_COLORS.navy : CUSTOMER_COLORS.surfaceMuted,
                        color: isDefault ? '#ffffff' : CUSTOMER_COLORS.inkBody,
                      }}
                    />

                    {isDefault && (
                      <Typography
                        component="span"
                        sx={{
                          fontFamily: CUSTOMER_FONTS.body,
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: CUSTOMER_COLORS.success,
                        }}
                      >
                        Active Default
                      </Typography>
                    )}
                  </Box>

                  <Typography
                    sx={{
                      fontFamily: CUSTOMER_FONTS.body,
                      fontSize: isSingleAddress ? '0.95rem' : '0.9rem',
                      fontWeight: 700,
                      color: CUSTOMER_COLORS.inkPrimary,
                      lineHeight: 1.45,
                      mb: 0.4,
                    }}
                  >
                    {addr.address}
                  </Typography>

                  <Typography
                    sx={{
                      fontFamily: CUSTOMER_FONTS.body,
                      fontSize: '0.84rem',
                      color: CUSTOMER_COLORS.inkMuted,
                      mb: 1.25,
                    }}
                  >
                    {addr.city}, {addr.province} {addr.zipCode}
                  </Typography>

                  <Typography
                    sx={{
                      ...customerTabularNumberSx,
                      fontFamily: CUSTOMER_FONTS.body,
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      color: CUSTOMER_COLORS.navy,
                    }}
                  >
                    {addr.contactNumber}
                  </Typography>
                </CardContent>

                {!isSingleAddress && <Divider sx={{ borderColor: CUSTOMER_COLORS.border }} />}

                <Box
                  sx={{
                    px: { xs: 2.25, sm: 2.75 },
                    py: isSingleAddress ? { xs: 1.5, sm: 2.5 } : 1.5,
                    borderTop: isSingleAddress
                      ? { xs: `1px solid ${CUSTOMER_COLORS.border}`, sm: 'none' }
                      : 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isSingleAddress
                      ? { xs: 'space-between', sm: 'flex-end' }
                      : 'space-between',
                    gap: 1.25,
                    flexShrink: 0,
                  }}
                >
                  <Button
                    size="small"
                    variant="outlined"
                    onClick={() => onOpenEditAddressModal(addr)}
                    sx={{
                      ...customerSecondaryButtonSx,
                      minHeight: 36,
                      px: 2,
                      fontSize: '0.8rem',
                    }}
                  >
                    Edit Address
                  </Button>

                  {!isDefault && (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                      <Button
                        size="small"
                        variant="text"
                        onClick={() => onSetDefaultAddress(addr.id)}
                        sx={{
                          fontFamily: CUSTOMER_FONTS.heading,
                          fontWeight: 700,
                          textTransform: 'none',
                          color: CUSTOMER_COLORS.navy,
                          fontSize: '0.8rem',
                          borderRadius: '8px',
                          px: 1.25,
                          '&:hover': { bgcolor: CUSTOMER_COLORS.navyTint },
                        }}
                      >
                        Set Default
                      </Button>

                      <Tooltip title="Delete this delivery address">
                        <IconButton
                          size="small"
                          aria-label="Delete delivery address"
                          onClick={() => onRequestDeleteAddress(addr.id)}
                          sx={{
                            color: CUSTOMER_COLORS.dangerText,
                            border: `1px solid ${CUSTOMER_COLORS.dangerBorder}`,
                            borderRadius: '8px',
                            width: 34,
                            height: 34,
                            '&:hover': { bgcolor: CUSTOMER_COLORS.dangerBg },
                          }}
                        >
                          <i className="fi fi-rr-trash" style={{ fontSize: 13 }} />
                        </IconButton>
                      </Tooltip>
                    </Box>
                  )}
                </Box>
              </Card>
            );
          })}
        </Box>
      )}
    </Paper>
  );
};

export default SavedAddressesPanel;
