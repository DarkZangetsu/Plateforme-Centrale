import { format, subDays, startOfDay, endOfDay } from 'date-fns';

const TIME_RANGES = {
  today: {
    label: "Dernier 24H",
    days: 1,
    formatTime: (date) => format(date, 'HH:mm'),
    getRange: () => ({
      from: startOfDay(new Date()),
      to: endOfDay(new Date())
    })
  },
  week: {
    label: "7 derniers jours",
    days: 7,
    formatTime: (date) => format(date, 'EEE'),
    getRange: () => ({
      from: startOfDay(subDays(new Date(), 6)),
      to: endOfDay(new Date())
    })
  },
  month: {
    label: "30 derniers jours",
    days: 30,
    formatTime: (date) => `Semaine ${Math.ceil(format(date, 'd') / 7)}`,
    getRange: () => ({
      from: startOfDay(subDays(new Date(), 29)),
      to: endOfDay(new Date())
    })
  },
  year: {
    label: "12 derniers mois",
    days: 365,
    formatTime: (date) => format(date, 'MMM'),
    getRange: () => ({
      from: startOfDay(subDays(new Date(), 364)),
      to: endOfDay(new Date())
    })
  },
  custom: {
    label: "Personnalisé",
    days: null,
    formatTime: (date) => format(date, 'dd/MM/yyyy'),
    getRange: () => null
  }
};

export default TIME_RANGES;