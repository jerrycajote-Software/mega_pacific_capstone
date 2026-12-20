import React, { useEffect } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Button,
  Container,
  Divider,
  Link,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography
} from '@mui/material';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PolicySectionCard from '../../components/legal/PolicySectionCard';
import {
  KEY_POLICY_HIGHLIGHTS,
  POLICY_META,
  PRIVACY_SECTIONS,
  TERMS_SECTIONS
} from '../../data/policyContent';
import { openCustomerSupport } from '../../utils/supportEvents';

// Customer-facing Terms & Conditions and Data Privacy Policy page
const TermsAndConditionsPage = ({ defaultTab = 'terms' }) => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const queryTab = searchParams.get('tab');
  const activeTab = (queryTab === 'privacy' || queryTab === 'terms')
    ? queryTab
    : (defaultTab === 'privacy' ? 'privacy' : 'terms');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeSections = activeTab === 'privacy' ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  const handleSelectPolicyTab = (_event, nextTab) => {
    setSearchParams({ tab: nextTab }, { replace: true });
  };

  const handleJumpToPolicySection = (sectionId) => {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOpenSupportFromPolicy = () => {
    openCustomerSupport();
  };

  const handleNavigateToHome = () => {
    navigate('/dashboard');
  };

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 1.5, md: 3 } }}>
      {/* Breadcrumb navigation */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 2, flexWrap: 'wrap' }}>
        <Link
          component={RouterLink}
          to="/dashboard"
          underline="none"
          color="text.secondary"
          sx={{ fontSize: '0.85rem', fontWeight: 500, '&:hover': { color: '#1e3a8a' } }}
        >
          Home
        </Link>
        <ChevronRightIcon sx={{ fontSize: 16, color: 'text.disabled' }} />
        <Typography variant="body2" color="text.primary" sx={{ fontWeight: 600, fontSize: '0.85rem' }}>
          {activeTab === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
        </Typography>
      </Box>

      {/* Page heading and effective date */}
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 4 },
          mb: 3,
          borderRadius: '12px',
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          boxShadow: 'none'
        }}
      >
        <Typography
          variant="overline"
          sx={{
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 800,
            letterSpacing: '0.1em',
            color: (theme) => (theme.palette.mode === 'dark' ? '#93c5fd' : '#1e3a8a')
          }}
        >
          {POLICY_META.companyName}
        </Typography>
        <Typography
          variant="h4"
          sx={{
            fontFamily: '"Roboto", sans-serif',
            fontWeight: 800,
            fontSize: { xs: '1.6rem', sm: '2rem' },
            color: 'text.primary',
            mt: 0.5,
            mb: 1
          }}
        >
          Terms & Conditions and Data Privacy Policy
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 740, lineHeight: 1.65 }}>
          Clear rules on custom-cut roofing and steel orders, PayPal and Cash-on-Delivery payments,
          cancellations and refunds, and how we protect the personal details you share with us.
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5, fontWeight: 600 }}>
          Effective Date: {POLICY_META.effectiveDate}
        </Typography>

        {/* Key policy highlights grid */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(4, 1fr)' },
            gap: 1.5,
            mt: 3
          }}
        >
          {KEY_POLICY_HIGHLIGHTS.map((item) => (
              <Box
              key={item.id}
              sx={{
                p: 1.75,
                borderRadius: '8px',
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc'
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  color: (theme) => (theme.palette.mode === 'dark' ? '#93c5fd' : '#1e3a8a'),
                  display: 'block',
                  mb: 0.5
                }}
              >
                {item.label}
              </Typography>
              <Typography variant="body2" color="text.primary" sx={{ fontSize: '0.82rem', lineHeight: 1.45, fontWeight: 500 }}>
                {item.value}
              </Typography>
            </Box>
          ))}
        </Box>
      </Paper>

      {/* Policy category tabs */}
      <Paper
        elevation={0}
        sx={{
          mb: 3,
          borderRadius: '12px',
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
          boxShadow: 'none',
          px: { xs: 1, sm: 2 }
        }}
      >
        <Tabs
          value={activeTab}
          onChange={handleSelectPolicyTab}
          aria-label="Policy document tabs"
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            '& .MuiTab-root': {
              fontFamily: '"Roboto", sans-serif',
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.92rem',
              minHeight: 52
            }
          }}
        >
          <Tab value="terms" label="Terms & Conditions" />
          <Tab value="privacy" label="Privacy Policy (Data Protection)" />
        </Tabs>
      </Paper>

      {/* Main layout: section index on desktop + policy cards */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '260px minmax(0, 1fr)' },
          gap: 3,
          alignItems: 'start'
        }}
      >
        {/* Quick section navigation */}
        <Paper
          elevation={0}
          sx={{
            p: 2.25,
            borderRadius: '12px',
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
            boxShadow: 'none',
            position: { md: 'sticky' },
            top: { md: 88 }
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'text.secondary',
              display: 'block',
              mb: 1.5
            }}
          >
            On This Page
          </Typography>
          <Stack spacing={0.5}>
            {activeSections.map((section) => (
              <Box
                key={section.id}
                component="button"
                type="button"
                onClick={() => handleJumpToPolicySection(section.id)}
                sx={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1,
                  px: 1.25,
                  py: 1,
                  borderRadius: '8px',
                  border: 'none',
                  bgcolor: 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  color: 'text.secondary',
                  fontFamily: 'inherit',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  transition: 'background-color 0.15s ease, color 0.15s ease',
                  '&:hover': {
                    bgcolor: (theme) =>
                      theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9',
                    color: 'text.primary'
                  }
                }}
              >
                <span>
                  {section.number}. {section.title}
                </span>
                <ChevronRightIcon sx={{ fontSize: 16, flexShrink: 0, opacity: 0.7 }} />
              </Box>
            ))}
          </Stack>
        </Paper>

        {/* Active tab sections */}
        <Stack spacing={2.5}>
          {activeSections.map((section) => (
            <PolicySectionCard key={section.id} section={section} />
          ))}

          {/* Contact and questions card */}
          <Paper
            elevation={0}
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              borderRadius: '12px',
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
              boxShadow: 'none'
            }}
          >
            <Typography variant="h6" sx={{ fontFamily: '"Roboto", sans-serif', fontWeight: 800, fontSize: '1.08rem', color: 'text.primary', mb: 0.75 }}>
              Questions About Orders, Refunds, or Your Privacy?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65, mb: 2 }}>
              If you have questions about these policies, want to clarify custom-cut order measurements, or need help with
              your personal data, reach out to our team directly.
            </Typography>

            <Divider sx={{ my: 2 }} />

            <Stack spacing={0.75} sx={{ mb: 2.5 }}>
              <Typography variant="body2" color="text.primary">
                <strong>Office & Store Pick-Up:</strong> {POLICY_META.address}
              </Typography>
              <Typography variant="body2" color="text.primary">
                <strong>Telephone:</strong> {POLICY_META.telephone} &nbsp;|&nbsp; <strong>Mobile:</strong> {POLICY_META.mobile}
              </Typography>
              <Typography variant="body2" color="text.primary">
                <strong>Email:</strong> {POLICY_META.email}
              </Typography>
            </Stack>

            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5 }}>
              <Button
                variant="contained"
                onClick={handleOpenSupportFromPolicy}
                sx={{
                  background: 'none',
                  bgcolor: '#1e3a8a',
                  boxShadow: 'none',
                  '&:hover': { background: 'none', bgcolor: '#172554', boxShadow: 'none' },
                  textTransform: 'none',
                  fontFamily: '"Roboto", sans-serif',
                  fontWeight: 700,
                  borderRadius: '8px',
                  minHeight: 42,
                  px: 2.5
                }}
              >
                Open Customer Support
              </Button>
              <Button
                variant="outlined"
                onClick={handleNavigateToHome}
                sx={{
                  textTransform: 'none',
                  fontFamily: '"Roboto", sans-serif',
                  fontWeight: 700,
                  borderRadius: '8px',
                  borderColor: '#cbd5e1',
                  color: '#0f172a',
                  minHeight: 42,
                  px: 2.5,
                  '&:hover': { bgcolor: '#f8fafc', borderColor: '#94a3b8' }
                }}
              >
                Return to Home
              </Button>
            </Box>
          </Paper>
        </Stack>
      </Box>
    </Container>
  );
};

export default TermsAndConditionsPage;
