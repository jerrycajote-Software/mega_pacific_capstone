import React from 'react';
import {
  Box,
  Grid,
  Typography,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  CircularProgress,
  Button,
  TextField,
  InputAdornment,
  FormControlLabel,
  Switch,
  Collapse,
  Divider
} from '@mui/material';
import { CustomLocationOnIcon } from '../icons';
import { DEFAULT_VEHICLE_RULES } from '../../utils/deliveryFeeCalculator';

const formatTopLoadSummary = (vehicle) => {
  const topTiers = (vehicle?.tlaTiers ?? []).filter((t) => t.minLength > vehicle.maxBedLength);
  if (vehicle?.code === 'TRACTOR_HEAD') {
    const surcharge = topTiers[0]?.tla ?? 8000;
    return `Case-to-case / Heavy Rigging: ₱${Number(surcharge).toLocaleString()}`;
  }
  const tierLabels = topTiers.map((t) => `${t.minLength}–${t.maxLength}m: ₱${Number(t.tla || 0).toLocaleString()}`);
  return `${tierLabels.join(' | ')} (Max ${vehicle?.maxTopWeight ?? 0} mt)`;
};

const DeliveryFleetRateControls = ({
  deliverySettings,
  setDeliverySettings,
  savingDelivery,
  showVehicleRatesModal,
  handleToggleVehicleMatrix,
  handleSaveDeliverySettings,
  handleToggleDefaultFleetRates,
  handleRestoreDefaultFleetRates,
  handleUpdateVehicleField,
  handleUpdateVehicleTierFee
}) => {
  const useDefault = deliverySettings?.useDefaultFleetRates !== false;
  const displayedVehicles = useDefault
    ? (deliverySettings?.defaultVehicleSpecs ?? DEFAULT_VEHICLE_RULES)
    : (deliverySettings?.customVehicleSpecs ?? deliverySettings?.vehicleSpecs ?? DEFAULT_VEHICLE_RULES);

  return (
    <Box
      component="section"
      className="erp-section"
      sx={{
        pb: 3,
        borderBottom: '1px solid var(--erp-border)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          alignItems: { xs: 'flex-start', md: 'center' },
          gap: 1.5,
          mb: 2.25,
        }}
      >
        <div>
          <Typography variant="subtitle1" fontWeight={700} sx={{ color: 'var(--erp-text)', letterSpacing: '-0.01em' }}>
            Delivery Fuel &amp; Fleet Rate Controls
          </Typography>
          <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
            Origin: <strong style={{ color: 'var(--erp-text)' }}>Mega Pacific Imus Plant</strong> · Live delivery fee parameters applied at customer checkout
          </Typography>
        </div>

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <button
            type="button"
            className="erp-btn-secondary"
            onClick={handleToggleVehicleMatrix}
          >
            {showVehicleRatesModal ? 'Hide Truck Rates' : 'Configure Truck Rates'}
          </button>
          <button
            type="button"
            className="erp-btn-primary"
            onClick={handleSaveDeliverySettings}
            disabled={savingDelivery}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            {savingDelivery && <CircularProgress size={13} color="inherit" />}
            <span>{savingDelivery ? 'Saving Settings...' : 'Save Delivery Settings'}</span>
          </button>
        </Stack>
      </Box>

      <Grid container spacing={2} alignItems="center">
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <TextField
            fullWidth
            size="small"
            label="Current Diesel Price (DP)"
            value={deliverySettings?.dieselPrice ?? 105}
            onChange={(e) => setDeliverySettings((prev) => ({ ...prev, dieselPrice: e.target.value }))}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start">₱</InputAdornment>,
                endAdornment: <InputAdornment position="end">/ Liter</InputAdornment>,
              }
            }}
            helperText="Fuel unit rate"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <TextField
            fullWidth
            size="small"
            label="Admin Cost / PMS Rate"
            value={deliverySettings?.adminCostPct ?? 20}
            onChange={(e) => setDeliverySettings((prev) => ({ ...prev, adminCostPct: e.target.value }))}
            slotProps={{
              input: {
                endAdornment: <InputAdornment position="end">%</InputAdornment>,
              }
            }}
            helperText="Overhead & PMS rate (Guideline: 20%)"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <TextField
            fullWidth
            size="small"
            disabled
            label="Manufacturing Plant Origin"
            value={deliverySettings?.plantOrigin ?? 'Mega Pacific Imus Plant (Imus, Cavite)'}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <CustomLocationOnIcon size={14} color="var(--erp-text-muted)" />
                  </InputAdornment>
                ),
              }
            }}
            helperText="Origin for CALABARZON route quotations"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <FormControlLabel
            control={
              <Switch
                checked={Boolean(deliverySettings?.includeDepreciation)}
                onChange={(e) => setDeliverySettings((prev) => ({ ...prev, includeDepreciation: e.target.checked }))}
                color="primary"
              />
            }
            label={
              <Box>
                <Typography variant="body2" fontWeight={600} sx={{ color: 'var(--erp-text)' }}>
                  Vehicle Wear &amp; Tear
                </Typography>
                <Typography variant="caption" sx={{ color: 'var(--erp-text-muted)' }}>
                  Include depreciation in base subtotal
                </Typography>
              </Box>
            }
          />
        </Grid>
      </Grid>

      <Collapse in={showVehicleRatesModal} timeout="auto" unmountOnExit>
        <Divider sx={{ my: 2.5, borderColor: 'var(--erp-border)' }} />
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, justifyContent: 'space-between', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 1.5, mb: 2 }}>
          <Stack direction="row" spacing={1.25} alignItems="center" flexWrap="wrap">
            <Typography variant="subtitle2" fontWeight={700} sx={{ color: 'var(--erp-text)' }}>
              {useDefault
                ? 'Delivery Truck Rate Reference Table (Guideline Rates)'
                : 'Delivery Truck Rate Table (Custom Editable Mode)'}
            </Typography>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '2px 8px',
                borderRadius: 4,
                fontSize: 11,
                fontWeight: 600,
                background: useDefault ? 'var(--erp-success-soft)' : 'var(--erp-warning-soft)',
                color: useDefault ? 'var(--erp-success)' : 'var(--erp-warning)',
              }}
            >
              {useDefault ? 'Default Guidelines Active' : 'Custom Truck Rates Active'}
            </span>
          </Stack>

          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            {!useDefault && (
              <Button
                variant="outlined"
                size="small"
                color="warning"
                onClick={handleRestoreDefaultFleetRates}
                sx={{ borderRadius: '6px', textTransform: 'none', fontWeight: 600, fontSize: '0.75rem' }}
              >
                Restore Default Truck Rates
              </Button>
            )}
            <FormControlLabel
              sx={{ m: 0 }}
              control={
                <Switch
                  size="small"
                  checked={useDefault}
                  onChange={(e) => handleToggleDefaultFleetRates(e.target.checked)}
                  color="primary"
                />
              }
              label={
                <Box sx={{ ml: 0.5 }}>
                  <Typography variant="caption" fontWeight={700} sx={{ display: 'block', lineHeight: 1.2, color: 'var(--erp-text)' }}>
                    Use Default Guideline Rates
                  </Typography>
                  <Typography variant="caption" sx={{ fontSize: '0.68rem', color: 'var(--erp-text-muted)' }}>
                    {useDefault ? 'Turn off to edit truck rates' : 'Turn on to lock default rates'}
                  </Typography>
                </Box>
              }
            />
          </Stack>
        </Box>

        <TableContainer className="erp-ledger">
          <Table size="small">
            <TableHead sx={{ bgcolor: 'transparent' }}>
              <TableRow
                sx={{
                  '& th': {
                    borderBottom: '1px solid var(--erp-border)',
                    color: 'var(--erp-text-muted)',
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    '&:first-of-type': { pl: 0 },
                    '&:last-of-type': { pr: 0 },
                  },
                }}
              >
                <TableCell>Truck Type</TableCell>
                <TableCell>Fuel Economy (KL)</TableCell>
                <TableCell>Manpower (TM)</TableCell>
                <TableCell>Bed Load Capacity</TableCell>
                <TableCell>Top Load Capacity &amp; Surcharge (TLA)</TableCell>
                <TableCell>Depreciation (VD)</TableCell>
              </TableRow>
            </TableHead>
            <TableBody
              sx={{
                fontSize: '0.75rem',
                '& td': {
                  borderBottom: '1px solid var(--erp-border)',
                  color: 'var(--erp-text)',
                  '&:first-of-type': { pl: 0 },
                  '&:last-of-type': { pr: 0 },
                },
              }}
            >
              {displayedVehicles.map((vehicle, vIdx) => (
                <TableRow key={vehicle.code || vIdx} hover>
                  <TableCell sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{vehicle.type}</TableCell>
                  <TableCell className="erp-tabular">
                    {useDefault ? (
                      `${vehicle.kl} km/L`
                    ) : (
                      <TextField
                        size="small"
                        type="number"
                        value={vehicle.kl}
                        onChange={(e) => handleUpdateVehicleField(vehicle.code, 'kl', e.target.value)}
                        slotProps={{
                          htmlInput: { min: 0.5, step: 0.5, style: { padding: '4px 8px', fontSize: '0.78rem', width: 58 } },
                          input: { endAdornment: <InputAdornment position="end"><Typography variant="caption">km/L</Typography></InputAdornment> }
                        }}
                      />
                    )}
                  </TableCell>
                  <TableCell className="erp-tabular">
                    {useDefault ? (
                      `₱${Number(vehicle.manpower || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    ) : (
                      <TextField
                        size="small"
                        type="number"
                        value={vehicle.manpower}
                        onChange={(e) => handleUpdateVehicleField(vehicle.code, 'manpower', e.target.value)}
                        slotProps={{
                          htmlInput: { min: 0, step: 100, style: { padding: '4px 8px', fontSize: '0.78rem', width: 78 } },
                          input: { startAdornment: <InputAdornment position="start"><Typography variant="caption">₱</Typography></InputAdornment> }
                        }}
                      />
                    )}
                  </TableCell>
                  <TableCell className="erp-tabular">
                    {useDefault ? (
                      `Up to ${vehicle.maxBedLength}m, ${vehicle.maxBedWeight} mt`
                    ) : (
                      <Stack direction="row" spacing={1} alignItems="center">
                        <TextField
                          size="small"
                          type="number"
                          label="Max Length"
                          value={vehicle.maxBedLength}
                          onChange={(e) => handleUpdateVehicleField(vehicle.code, 'maxBedLength', e.target.value)}
                          slotProps={{
                            htmlInput: { min: 1, step: 0.5, style: { padding: '4px 6px', fontSize: '0.75rem', width: 48 } },
                            input: { endAdornment: <InputAdornment position="end"><Typography variant="caption">m</Typography></InputAdornment> }
                          }}
                        />
                        <TextField
                          size="small"
                          type="number"
                          label="Max Weight"
                          value={vehicle.maxBedWeight}
                          onChange={(e) => handleUpdateVehicleField(vehicle.code, 'maxBedWeight', e.target.value)}
                          slotProps={{
                            htmlInput: { min: 0.5, step: 0.5, style: { padding: '4px 6px', fontSize: '0.75rem', width: 48 } },
                            input: { endAdornment: <InputAdornment position="end"><Typography variant="caption">mt</Typography></InputAdornment> }
                          }}
                        />
                      </Stack>
                    )}
                  </TableCell>
                  <TableCell className="erp-tabular">
                    {useDefault ? (
                      formatTopLoadSummary(vehicle)
                    ) : (
                      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                        {(vehicle.tlaTiers ?? []).map((tier, tIdx) => {
                          if (tier.minLength <= vehicle.maxBedLength) return null;
                          const rangeLabel = vehicle.code === 'TRACTOR_HEAD'
                            ? 'Rigging Fee'
                            : `${tier.minLength}–${tier.maxLength}m`;
                          return (
                            <TextField
                              key={tIdx}
                              size="small"
                              type="number"
                              label={rangeLabel}
                              value={tier.tla}
                              onChange={(e) => handleUpdateVehicleTierFee(vehicle.code, tIdx, e.target.value)}
                              slotProps={{
                                htmlInput: { min: 0, step: 250, style: { padding: '4px 6px', fontSize: '0.75rem', width: 68 } },
                                input: { startAdornment: <InputAdornment position="start"><Typography variant="caption">₱</Typography></InputAdornment> }
                              }}
                            />
                          );
                        })}
                        {vehicle.code !== 'TRACTOR_HEAD' && (
                          <TextField
                            size="small"
                            type="number"
                            label="Max Top Wt"
                            value={vehicle.maxTopWeight}
                            onChange={(e) => handleUpdateVehicleField(vehicle.code, 'maxTopWeight', e.target.value)}
                            slotProps={{
                              htmlInput: { min: 0.5, step: 0.5, style: { padding: '4px 6px', fontSize: '0.75rem', width: 48 } },
                              input: { endAdornment: <InputAdornment position="end"><Typography variant="caption">mt</Typography></InputAdornment> }
                            }}
                          />
                        )}
                      </Stack>
                    )}
                  </TableCell>
                  <TableCell className="erp-tabular">
                    {useDefault ? (
                      `₱${Number(vehicle.depreciation || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    ) : (
                      <TextField
                        size="small"
                        type="number"
                        value={vehicle.depreciation}
                        onChange={(e) => handleUpdateVehicleField(vehicle.code, 'depreciation', e.target.value)}
                        slotProps={{
                          htmlInput: { min: 0, step: 500, style: { padding: '4px 8px', fontSize: '0.78rem', width: 82 } },
                          input: { startAdornment: <InputAdornment position="start"><Typography variant="caption">₱</Typography></InputAdornment> }
                        }}
                      />
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Collapse>
    </Box>
  );
};

export default DeliveryFleetRateControls;
