/**
 * The Mapbox Directions API's answer without a route as an Error the host can record: the API answers a failure
 * (no route between the points, a rejected token) with `{ code, message }` instead of `routes`
 * (docs.mapbox.com/api/navigation/directions, «Directions API errors»). Shared by the native and the web route monitor.
 */
export const directionsError = (json) => {
    const error = new Error(json?.message ?? json?.code ?? 'Directions API returned no route');
    error.code = json?.code;
    return error;
};
