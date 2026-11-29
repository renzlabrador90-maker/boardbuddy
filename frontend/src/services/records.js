export const errorMessage = error => error.response?.data?.message || 'Unable to connect. Please try again.';
export const pesos = value => value == null ? 'Not recorded' : new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(value);
