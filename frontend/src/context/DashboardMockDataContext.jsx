import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const DashboardMockDataContext = createContext({
  useMockData: false,
  setDashboardMockData: () => {},
  toggleDashboardMockData: () => {},
});

// Share the in-memory Live Data / Sample Data toggle between Owner and Finance dashboards
// Resets to Live Data automatically whenever the browser page reloads
export const DashboardMockDataProvider = ({ children }) => {
  const [useMockData, setUseMockData] = useState(false);

  const setDashboardMockData = useCallback((nextValue) => {
    setUseMockData(Boolean(nextValue));
  }, []);

  const toggleDashboardMockData = useCallback(() => {
    setUseMockData((prev) => !prev);
  }, []);

  const contextValue = useMemo(
    () => ({
      useMockData,
      setDashboardMockData,
      toggleDashboardMockData,
    }),
    [useMockData, setDashboardMockData, toggleDashboardMockData]
  );

  return (
    <DashboardMockDataContext.Provider value={contextValue}>
      {children}
    </DashboardMockDataContext.Provider>
  );
};

// Read and update the shared dashboard data mode toggle
export const useDashboardMockData = () => useContext(DashboardMockDataContext);
