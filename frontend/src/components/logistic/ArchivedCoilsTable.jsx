import React from 'react';
import { ErpTableRowsSkeleton } from '../common/AppSkeletons';
import { getColorHex } from '../../constants/roofingSpecs';

const METERS_PER_ROLL = 4100;

// Displays archived coil materials in Logistics with frozen stock balance and restore action
const ArchivedCoilsTable = ({
  archivedCoils = [],
  loading = false,
  onRequestRestoreCoil,
}) => {
  if (loading) {
    return (
      <div className="erp-section" style={{ padding: '12px 0' }}>
        <ErpTableRowsSkeleton rows={4} columns={5} />
      </div>
    );
  }

  if (archivedCoils.length === 0) {
    return (
      <div
        className="erp-section"
        style={{
          padding: '48px 16px',
          textAlign: 'center',
          color: 'var(--erp-text-muted)',
          fontSize: 13,
          borderBottom: '1px solid var(--erp-border)',
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--erp-text)', marginBottom: 4 }}>
          No Archived Coil Materials
        </div>
        <div>
          Coils archived from active inventory will appear here and remain blocked from Sales and customer ordering until restored.
        </div>
      </div>
    );
  }

  return (
    <div className="erp-section">
      <div className="erp-ledger">
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'transparent', borderBottom: '1px solid var(--erp-border)' }}>
              <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Color Finish
              </th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Thickness
              </th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Saved Stock Balance
              </th>
              <th style={{ padding: '10px 14px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)' }}>
                Archived On
              </th>
              <th style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--erp-text-muted)', textAlign: 'right' }}>
                Action
              </th>
            </tr>
          </thead>
          <tbody>
            {archivedCoils.map((coil) => {
              const hex = getColorHex(coil.color);
              const rollCount = coil.coilCount ?? 0;
              const meters =
                coil.availableMeters != null
                  ? Number(coil.availableMeters)
                  : rollCount * METERS_PER_ROLL;
              const archivedDateLabel = coil.archivedAt
                ? new Date(coil.archivedAt).toLocaleString()
                : '—';

              return (
                <tr key={coil.id} style={{ borderBottom: '1px solid var(--erp-border)' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div
                        style={{
                          width: 18,
                          height: 18,
                          borderRadius: '50%',
                          background: hex,
                          border: '1px solid rgba(15, 23, 42, 0.25)',
                          opacity: 0.65,
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--erp-text)' }}>{coil.color}</div>
                        <div style={{ fontSize: 11, color: 'var(--erp-text-muted)' }}>Archived Material</div>
                      </div>
                    </div>
                  </td>

                  <td style={{ padding: '12px 14px' }}>
                    <span
                      className="erp-mono"
                      style={{
                        display: 'inline-flex',
                        padding: '2px 8px',
                        borderRadius: 4,
                        background: 'var(--erp-surface-muted)',
                        color: 'var(--erp-text-muted)',
                        fontWeight: 600,
                        fontSize: 12,
                      }}
                    >
                      {coil.thickness}
                    </span>
                  </td>

                  <td className="erp-tabular" style={{ padding: '12px 14px' }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--erp-text)' }}>
                      {rollCount} {rollCount === 1 ? 'Roll' : 'Rolls'}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--erp-text-muted)' }}>
                      {meters.toLocaleString(undefined, { maximumFractionDigits: 2 })} m (frozen)
                    </div>
                  </td>

                  <td className="erp-tabular" style={{ padding: '12px 14px', fontSize: 12, color: 'var(--erp-text-muted)' }}>
                    {archivedDateLabel}
                  </td>

                  <td style={{ padding: '12px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      type="button"
                      onClick={() => onRequestRestoreCoil(coil)}
                      className="erp-btn-primary"
                      style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                    >
                      Restore Coil
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ArchivedCoilsTable;
