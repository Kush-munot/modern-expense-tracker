import React from 'react';

const PHONE_QUERY = '(max-width: 599.95px)';

// True while the screen is phone-sized. It starts false on the server and updates after the page loads.
export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const query = window.matchMedia(PHONE_QUERY);
    setIsMobile(query.matches);

    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  return isMobile;
}
