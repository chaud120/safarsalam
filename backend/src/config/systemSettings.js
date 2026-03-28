const systemSettings = {
  maintenanceMode: false,
  registrationEnabled: true,
  maxPassengers: 4,
  minRating: 3.0,
  emailNotifications: true,
  pushNotifications: true,
  tripReminders: true,
  reviewNotifications: true,
};

module.exports = {
  getSettings: () => ({ ...systemSettings }),
  updateSettings: (up) => {
    Object.assign(systemSettings, up);
    return { ...systemSettings };
  },
};