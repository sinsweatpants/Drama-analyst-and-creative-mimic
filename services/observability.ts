import * as Sentry from '@sentry/react';

export const initObservability = () => {
  if (import.meta.env.PROD && import.meta.env.VITE_SENTRY_DSN) {
    Sentry.init({
      dsn: import.meta.env.VITE_SENTRY_DSN,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0.1
    });
  }

  // Performance Monitoring
  if (typeof PerformanceObserver !== 'undefined') {
    const perfObserver = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        if (entry.entryType === 'measure') {
          console.log(`[PERF] ${entry.name}: ${entry.duration.toFixed(2)}ms`);
        }
      });
    });
    perfObserver.observe({ entryTypes: ['measure'] });
  }
};


