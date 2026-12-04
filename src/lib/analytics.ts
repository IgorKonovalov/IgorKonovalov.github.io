/**
 * GoatCounter site code: the `<code>` in `https://<code>.goatcounter.com`.
 * GoatCounter sets no cookies and stores no personal data, so the site needs
 * no consent banner for it. Empty disables counting.
 */
export const GOATCOUNTER_CODE = 'igorkonovalov';

/** The count endpoint, or undefined when counting is off. */
export const goatcounterEndpoint = (): string | undefined =>
  GOATCOUNTER_CODE
    ? `https://${GOATCOUNTER_CODE}.goatcounter.com/count`
    : undefined;
