let maintenanceMode = false;

module.exports = {
  isMaintenanceEnabled: () => maintenanceMode,
  setMaintenanceMode: (value) => {
    maintenanceMode = !!value;
    return maintenanceMode;
  },
};
