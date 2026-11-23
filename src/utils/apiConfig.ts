// API Configuration
export const API_CONFIG = {
  // Use proxy path for development, full URL for production
  BASE_URL: '', // localhost:8080 //fitness.tigerjeshy.live
  ENDPOINTS: {
    LOGIN: '/api/auth/login',
    LOGOUT: '/api/auth/logout',
    DEVELOPER_LOGIN: '/api/developer/login',
    DEVELOPER_SIGNUP: '/api/developer/signUp',
    GYMS: '/api/gyms',
    BRANCHES: '/api/branches',
    BRANCHES_SIMPLE: '/api/branches/simple',
    MEMBERS: '/api/members',
    MEMBERS_SP: '/api/members/sp',
    MEMBERS_STATS: '/api/members/stats',
    MEMBERS_FILTER: '/api/members/filter/gymUsers',
    MEMBERS_REGISTER: '/api/members/register',
    MEMBERS_REGISTER_EXISTING: '/api/members/register/existing',
    BIRTHDAYS_CURRENT_MONTH: '/api/members/birthdays/current-month',
    SUBSCRIPTIONS: '/api/subscriptions',
    SUBSCRIPTIONS_BY_BRANCH: '/api/subscriptions/branch',
    TRAINERS_BY_BRANCH: '/api/trainers/branch',
    TRAINERS_REGISTER: '/api/trainers/register',
    TRAINERS_DETAILS: '/api/trainers/details',
    TRAINERS: '/api/trainers',
    STAFF: '/api/staff',
    STAFF_REGISTER: '/api/staff/register',
    EXERCISE_PLANS: '/api/exercise-plans',
    WORKOUT_PLANS: '/api/workout-plans',
    // Reports-related endpoints
    REPORTS_MEMBER_COUNTS: '/api/reports/members/counts',
    REPORTS_TRANSACTIONS: '/api/reports/transactions',
    REPORTS_MEMBERSHIP: '/api/reports/membership',
    // Dashboard stats endpoint
    DASHBOARD_STATS: '/api/dashboard/sp/stats',
    // Revenue stats endpoint
    DASHBOARD_REVENUE: '/api/dashboard/revenue',
    // Dashboard summary endpoint (for payments cards)
    DASHBOARD_SUMMARY: '/api/dashboard/summary',
    // Payments-related endpoints (used in Payments.tsx)
    PAYMENT_TRANSACTIONS_MEMBERS_DETAILS: '/api/payment-transactions/members/details',
    PAYMENT_TRANSACTIONS_REMAINING_PAYMENT: '/api/payment-transactions/remaining-payment',
    ADDITIONAL_SUBSCRIPTIONS_PURCHASE: '/api/additional-subscriptions/purchase',
    MEMBER_UPCOMING_SUBSCRIPTIONS: '/api/payment-transactions/member',
    AUTH_ME: '/api/auth/me',
    UPDATE_ME: '/api/auth/update-me',
    WALLET_ADMIN_USERS: '/api/app/wallet/admin/all-users',
    BANNERS_CREATE: '/api/banners/create',
    BANNERS: '/api/banners',
    BANNERS_ACTIVE: '/api/banners/active',
    // Add more endpoints here as needed
  },
  // CORS configuration
  CORS: {
    ALLOWED_ORIGINS: ['http://localhost:3000', 'http://localhost:8081', 'http://fitness.tigerjeshy.live']
  }
};

// Store gym ID globally (will be set after fetching gym details)
let GYM_ID: number | null = null;

// Function to set gym ID after API call
export const setGymId = (id: number) => {
  GYM_ID = id;
};

// Function to get gym ID
export const getGymId = (): number | null => {
  return GYM_ID;
};

// Helper function to build full API URL
export const buildApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// List of endpoints that require mandatory token authentication
const TOKEN_REQUIRED_ENDPOINTS = [
  '/api/gyms',
  '/api/branches',
  '/api/members',
  '/api/members/sp',
  '/api/members/register',
  '/api/members/register/existing',
  '/api/subscriptions',
  '/api/subscriptions/branch',
  '/api/trainers/branch',
  '/api/trainers/register',
  '/api/trainers/details',
  '/api/trainers',
  '/api/staff',
  '/api/staff/register',
  '/api/exercise-plans',
  '/api/workout-plans',
  '/api/payments/details',
  '/api/payment-history',
  '/api/payment-history/member'
];

// Helper function to check if an endpoint requires mandatory token
const requiresTokenAuth = (endpoint: string): boolean => {
  return TOKEN_REQUIRED_ENDPOINTS.some(requiredEndpoint =>
    endpoint.includes(requiredEndpoint)
  );
};

// Helper function to create standardized fetch options with CORS
export const createFetchOptions = (method: string = 'GET', body?: any, includeAuth: boolean = true, endpoint?: string): RequestInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    // Allow requests from specified origins
    'Access-Control-Allow-Origin': API_CONFIG.CORS.ALLOWED_ORIGINS.join(', '),
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
  };

  // Check if token is mandatory for this endpoint
  const token = getAuthToken();
  const isTokenRequired = endpoint ? requiresTokenAuth(endpoint) : false;

  // Throw error if token is required but missing
  if (isTokenRequired && !token) {
    throw new Error('Authentication token is required for this operation. Please login first.');
  }

  // Add authorization header if token exists and auth is required
  if (includeAuth && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    mode: 'cors',
    credentials: 'include', // Include cookies in cross-origin requests if needed
  };
};

// Token Management Functions
export const getAuthToken = (): string | null => {
  return localStorage.getItem('authToken');
};

export const setAuthToken = (token: string): void => {
  localStorage.setItem('authToken', token);
};

export const removeAuthToken = (): void => {
  localStorage.removeItem('authToken');
};

export const isAuthenticated = (): boolean => {
  return getAuthToken() !== null;
};

// Branch Refresh Management System
type BranchRefreshCallback = () => void;
const branchRefreshCallbacks: Set<BranchRefreshCallback> = new Set();

// Subscribe to branch refresh notifications
export const subscribeToBranchRefresh = (callback: BranchRefreshCallback): (() => void) => {
  branchRefreshCallbacks.add(callback);
  // Return unsubscribe function
  return () => {
    branchRefreshCallbacks.delete(callback);
  };
};

// Notify all components that branches should be refreshed
export const notifyBranchRefresh = (): void => {
  console.log('Notifying all components to refresh branch data...');
  branchRefreshCallbacks.forEach(callback => {
    try {
      callback();
    } catch (error) {
      console.error('Error in branch refresh callback:', error);
    }
  });
};

// Revenue Refresh Management System
type RevenueRefreshCallback = () => void;
const revenueRefreshCallbacks: Set<RevenueRefreshCallback> = new Set();

// Subscribe to revenue refresh notifications
export const subscribeToRevenueRefresh = (callback: RevenueRefreshCallback): (() => void) => {
  revenueRefreshCallbacks.add(callback);
  // Return unsubscribe function
  return () => {
    revenueRefreshCallbacks.delete(callback);
  };
};

// Notify all components that revenue data should be refreshed
export const notifyRevenueRefresh = (): void => {
  console.log('Notifying all components to refresh revenue data...');
  revenueRefreshCallbacks.forEach(callback => {
    try {
      callback();
    } catch (error) {
      console.error('Error in revenue refresh callback:', error);
    }
  });
};

// Authentication API Functions
export interface LoginRequest {
  phone: string;
  password: string;
}

export interface User {
  id: number;
  fullName: string;
  email: string | null;
  phone: string;
  role: string;
  roleTitle: string;
  branchName: string;
  branchId: number;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: User;
}

export interface DeveloperSignupResponse {
  status: number;
  message: string;
  token: string;
}

export interface DeveloperLoginResponse {
  status: number;
  message: string;
  token: string;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

export interface UpdateMeResponse {
  success: boolean;
  message: string;
}

export interface DeveloperCredentials {
  username: string;
  password: string;
  phone?: string; // Making phone optional for backward compatibility
}

export interface DeveloperSignupCredentials extends DeveloperCredentials {
  accessToken: string;
  email: string;
}

export const registerDeveloper = async (credentials: DeveloperSignupCredentials): Promise<LoginResponse> => {
  try {
    console.log('Registering developer with credentials:', credentials);
    const response = await fetch(
      buildApiUrl(API_CONFIG.ENDPOINTS.DEVELOPER_SIGNUP),
      createFetchOptions('POST', credentials, false) // Don't include auth for registration
    );

    if (!response.ok) {
      throw new Error(`Developer registration failed`);
    }

    const data: DeveloperSignupResponse = await response.json();

    // Create a compatible LoginResponse object
    const loginResponse: LoginResponse = {
      success: data.status === 201,
      message: data.message,
      token: data.token,
      user: {
        id: 0, // Default values since we don't have these in the response
        fullName: credentials.username,
        email: credentials.email,
        phone: credentials.phone || '',
        role: 'Developer',
        roleTitle: 'Developer',
        branchName: 'Developer Console',
        branchId: 0
      }
    };

    if (data.token) {
      setAuthToken(data.token);
      // Store user data in localStorage for profile display
      localStorage.setItem('user', JSON.stringify(loginResponse.user));
      localStorage.setItem('isDeveloper', 'true');
    }

    return loginResponse;
  } catch (error) {
    console.error('Developer registration error:', error);
    throw error;
  }
};

export const loginDeveloper = async (credentials: DeveloperCredentials): Promise<LoginResponse> => {
  try {
    console.log('Logging in developer with credentials:', credentials);
    // Assume username field could be an email in login mode
    const loginData = {
      username: credentials.username,
      password: credentials.password,
      email: credentials.username // Send the username as email as well since it might be an email address
    };

    const response = await fetch(
      buildApiUrl(API_CONFIG.ENDPOINTS.DEVELOPER_LOGIN),
      createFetchOptions('POST', loginData, false) // Don't include auth for login
    );

    if (!response.ok) {
      throw new Error(`Developer login failed`);
    }

    const data: DeveloperLoginResponse = await response.json();

    // Create a compatible LoginResponse object
    const loginResponse: LoginResponse = {
      success: data.status === 200,
      message: data.message,
      token: data.token,
      user: {
        id: 0, // Default values since we don't have these in the response
        fullName: credentials.username,
        email: credentials.username, // Set email to username since we're using email for login
        phone: credentials.phone || '',
        role: 'Developer',
        roleTitle: 'Developer',
        branchName: 'Developer Console',
        branchId: 0
      }
    };

    if (data.token) {
      setAuthToken(data.token);

      // Try to fetch current user details from /api/auth/me
      try {
        const userResponse = await fetchCurrentUser();
        if (userResponse.success && userResponse.data) {
          // Update login response with fresh user data
          loginResponse.user = {
            id: userResponse.data.id,
            fullName: userResponse.data.fullName,
            email: userResponse.data.email || credentials.username,
            phone: userResponse.data.phone || '',
            role: userResponse.data.role,
            roleTitle: userResponse.data.role,
            branchName: userResponse.data.branchName || 'Developer Console',
            branchId: 0
          };
          localStorage.setItem('user', JSON.stringify(loginResponse.user));
        } else {
          // Fallback to original user data
          localStorage.setItem('user', JSON.stringify(loginResponse.user));
        }
      } catch (userError) {
        console.warn('Failed to fetch user details after developer login:', userError);
        // Still proceed with login even if user details fetch fails
        localStorage.setItem('user', JSON.stringify(loginResponse.user));
      }

      localStorage.setItem('isDeveloper', 'true');
    }

    return loginResponse;
  } catch (error) {
    console.error('Developer login error:', error);
    throw error;
  }
};

export const loginUser = async (credentials: LoginRequest): Promise<LoginResponse> => {
  try {
    const response = await fetch(
      buildApiUrl(API_CONFIG.ENDPOINTS.LOGIN),
      createFetchOptions('POST', credentials, false) // Don't include auth for login
    );

    if (!response.ok) {
      throw new Error(`Login failed`);
    }

    const data: LoginResponse = await response.json();

    if (data.success && data.token) {
      setAuthToken(data.token);

      // Fetch current user details from /api/auth/me
      try {
        const userResponse = await fetchCurrentUser();
        if (userResponse.success && userResponse.data) {
          // Store updated user data in localStorage
          localStorage.setItem('user', JSON.stringify(userResponse.data));
          // Update the login response with fresh user data
          data.user = {
            id: userResponse.data.id,
            fullName: userResponse.data.fullName,
            email: userResponse.data.email || '',
            phone: userResponse.data.phone || '',
            role: userResponse.data.role,
            roleTitle: userResponse.data.role,
            branchName: userResponse.data.branchName || '',
            branchId: 0 // Default value since not provided in /api/auth/me
          };
        }
      } catch (userError) {
        console.warn('Failed to fetch user details after login:', userError);
        // Still proceed with login even if user details fetch fails
        localStorage.setItem('user', JSON.stringify(data.user));
      }
    }

    return data;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

export const logout = async (): Promise<LogoutResponse> => {
  try {
    const response = await fetch(
      buildApiUrl(API_CONFIG.ENDPOINTS.LOGOUT),
      createFetchOptions('POST', {}, true) // Include auth token for logout
    );

    if (!response.ok) {
      throw new Error(`Logout failed: ${response.status}`);
    }

    const data: LogoutResponse = await response.json();

    if (data.success) {
      // Clear all stored data
      removeAuthToken();
      localStorage.removeItem('user');
      localStorage.removeItem('currentUser');
      localStorage.removeItem('isDeveloper');
    }

    return data;
  } catch (error) {
    console.error('Logout error:', error);
    // Still clear local data even if the API request fails
    removeAuthToken();
    localStorage.removeItem('user');
    localStorage.removeItem('currentUser');
    localStorage.removeItem('isDeveloper');
    throw error;
  }
};

// Helper function to get user data from localStorage
export const getUserData = (): User | null => {
  try {
    const userData = localStorage.getItem('user');
    return userData ? JSON.parse(userData) : null;
  } catch (error) {
    console.error('Error parsing user data:', error);
    return null;
  }
};

// Fetch current user details from /api/auth/me
export const fetchCurrentUser = async (): Promise<{
  success: boolean;
  message: string;
  data: {
    id: number;
    fullName: string;
    role: string;
    email: string;
    phone: string | null;
    gender: string | null;
    dob: string | null;
    createdAt: string;
    branchName: string | null;
  }
}> => {
  const url = buildApiUrl(API_CONFIG.ENDPOINTS.AUTH_ME);
  const response = await fetch(url, createFetchOptions('GET', undefined, true));

  if (!response.ok) {
    throw new Error(`Failed to fetch current user: ${response.status}`);
  }

  const data = await response.json();
  return data;
};

// Function to fetch current user details from /api/auth/me
export const fetchUserDetails = async (): Promise<{
  success: boolean;
  message: string;
  data: {
    id: number;
    fullName: string;
    role: string;
    email: string;
    phone: string | null;
    gender: string | null;
    dob: string | null;
    createdAt: string;
    branchName: string | null;
  }
}> => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.AUTH_ME);
    const response = await fetch(url, createFetchOptions('GET', undefined, true));

    if (!response.ok) {
      throw new Error('Failed to fetch current user details');
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching current user details:', error);
    throw error;
  }
};

// Update current user details using /api/auth/update-me endpoint
export const updateMe = async (userData: any): Promise<UpdateMeResponse> => {
  try {
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.UPDATE_ME);
    const response = await fetch(url, createFetchOptions('PUT', userData, true));

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to update user details');
    }

    const data: UpdateMeResponse = await response.json();
    return data;
  } catch (error) {
    console.error('Error updating user details:', error);
    throw error;
  }
};

// API Functions for Payments component

// Fetch payments data
export const fetchPaymentsData = async () => {
  try {
    const endpoint = API_CONFIG.ENDPOINTS.PAYMENT_TRANSACTIONS_MEMBERS_DETAILS;
    const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, endpoint));

    if (!response.ok) {
      throw new Error(`Error fetching payments: ${response.status}`);
    }

    const data = await response.json();
    console.log('Payments API response:', data); // Add logging to see what the API returns

    // Extract gym info from the first payment record if available
    const firstPayment = data.payments && data.payments.length > 0 ? data.payments[0] : null;

    return {
      payments: data.payments || [],
      gymInfo: {
        name: firstPayment?.gymName || data.gymName || 'Future Fitness', // Get gym name from first payment
        address: firstPayment?.branchAddress || data.branchAddress || '123 Fitness Street, Nellore',
        phone: firstPayment?.gymPhone || data.gymPhone || '+91 98765 43210'
      }
    };
  } catch (error) {
    console.error('Failed to fetch payments:', error);
    // Return fallback data
    return {
      payments: [],
      gymInfo: {
        name: 'Future Fitness',
        address: '123 Fitness Street, Nellore',
        phone: '+91 98765 43210'
      }
    };
  }
};

// Process a payment
export const processPayment = async (paymentData: {
  memberId: number;
  amountPaying: number;
  paymentMethod: string;
  notes?: string;
}) => {
  try {
    const endpoint = API_CONFIG.ENDPOINTS.PAYMENT_TRANSACTIONS_REMAINING_PAYMENT;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('POST', paymentData, true, endpoint)
    );

    const data = await response.json();
    const result = { success: response.ok, data };

    // If payment was successful, notify revenue refresh
    if (result.success) {
      notifyRevenueRefresh();
    }

    return result;
  } catch (error) {
    console.error('Error processing payment:', error);
    return {
      success: false,
      data: {
        status: 500,
        message: 'Network error. Please check your connection and try again.'
      }
    };
  }
};

// Fetch payment history for a specific member
export const fetchPaymentHistoryByMember = async (memberId: number) => {
  try {
    // Using the new detailed history endpoint
    const endpoint = `/api/payment-transactions/member/${memberId}/detailed-history`;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('GET', undefined, true, endpoint)
    );

    if (!response.ok) {
      throw new Error(`Error fetching payment history: ${response.status}`);
    }

    const data = await response.json();
    console.log('Payment history API response:', data);

    // The new API returns the array directly
    return {
      status: 200,
      message: 'Payment history retrieved successfully',
      paymentHistories: Array.isArray(data) ? data : []
    };
  } catch (error) {
    console.error('Failed to fetch payment history:', error);
    // Return fallback data with error indication
    return {
      status: 500,
      message: 'Failed to load payment history. Please try again.',
      paymentHistories: []
    };
  }
};

// Fetch membership history for a specific member (timeline)
export const fetchMembershipHistory = async (memberId: number) => {
  try {
    const endpoint = `/api/members/${memberId}/membership-history`;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('GET', undefined, true, endpoint)
    );

    if (!response.ok) {
      throw new Error(`Error fetching membership history: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to fetch membership history:', error);
    throw error;
  }
};

// API Functions for GymUsers component

// Fetch branches (simple)
export const fetchBranches = async () => {
  const endpoint = API_CONFIG.ENDPOINTS.BRANCHES;
  const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, endpoint));

  // For 404 responses, we want to return the JSON response instead of throwing
  if (response.status === 404) {
    const result = await response.json();
    console.log('Branches API response (404):', result);
    return result; // Return the JSON response with statusCode, message, and empty branches array
  }

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// Fetch branches (simple endpoint for navbar)
export const fetchBranchesSimple = async () => {
  const endpoint = API_CONFIG.ENDPOINTS.BRANCHES_SIMPLE;
  const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, endpoint));

  // For 404 responses, we want to return the JSON response instead of throwing
  if (response.status === 404) {
    const result = await response.json();
    console.log('Branches Simple API response (404):', result);
    return result; // Return the JSON response with statusCode, message, and empty branches array
  }

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// Fetch all subscriptions
export const fetchSubscriptions = async () => {
  try {
    const endpoint = API_CONFIG.ENDPOINTS.SUBSCRIPTIONS;
    const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, endpoint));

    // For 404 and 403 responses, we want to return the JSON response instead of throwing
    if (response.status === 404 || response.status === 403) {
      const result = await response.json();
      console.log(`Subscriptions API response (${response.status}):`, result);
      return result; // Return the JSON response with statusCode, message, and subscriptions array
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log('Subscriptions API response:', result);

    return result;
  } catch (error) {
    console.error('Error fetching subscriptions:', error);
    throw error;
  }
};

// Create a new subscription plan
export const createSubscription = async (subscriptionData: {
  branchId: number;
  planType: string;
  price: number;
  discount: number;
  finalPrice: number;
  description: string;
  isActive: boolean;
  features: Array<{
    featureName: string;
  }>;
}) => {
  try {
    console.log('Creating subscription plan with data:', subscriptionData);

    // Send a POST request to /api/subscriptions with the subscription data
    // Using the format specified in the requirements
    const endpoint = API_CONFIG.ENDPOINTS.SUBSCRIPTIONS;
    const response = await fetch(buildApiUrl(endpoint), createFetchOptions('POST', subscriptionData, true, endpoint));

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;

        // Return the error data with status code
        return {
          ...errorData,
          statusCode: errorData.statusCode || response.status,
          message: errorData.message || `HTTP error! status: ${response.status}`
        };
      } catch (parseError) {
        // If not JSON, get as text
        const errorText = await response.text();
        console.error('API error response (Text):', errorText);
        errorMessage = `${errorMessage}, details: ${errorText}`;

        // Return an error object with status code
        return {
          statusCode: response.status,
          message: errorMessage
        };
      }
    }

    const result = await response.json();
    console.log('API create subscription response:', result);

    return result;
  } catch (error) {
    console.error('Error creating subscription:', error);
    throw error;
  }
};

// Update an existing subscription plan
export const updateSubscription = async (
  subscriptionId: number,
  subscriptionData: {
    branchId?: number;
    planType?: string;
    price?: number;
    discount?: number;
    finalPrice?: number;
    description?: string;
    isActive?: boolean;
    features?: Array<{
      featureName: string;
    }>;
  }
) => {
  try {
    console.log(`Updating subscription plan ${subscriptionId} with data:`, subscriptionData);

    // Send a PUT request to /api/subscriptions/{id} with the subscription data
    const endpoint = `${API_CONFIG.ENDPOINTS.SUBSCRIPTIONS}/${subscriptionId}`;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('PUT', subscriptionData, true, API_CONFIG.ENDPOINTS.SUBSCRIPTIONS)
    );

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;

        // Return the error data with status code
        return {
          ...errorData,
          statusCode: errorData.statusCode || response.status,
          message: errorData.message || `HTTP error! status: ${response.status}`
        };
      } catch (parseError) {
        // If not JSON, get as text
        const errorText = await response.text();
        console.error('API error response (Text):', errorText);
        errorMessage = `${errorMessage}, details: ${errorText}`;

        // Return an error object with status code
        return {
          statusCode: response.status,
          message: errorMessage
        };
      }
    }

    const result = await response.json();
    console.log('API update subscription response:', result);

    return result;
  } catch (error) {
    console.error('Error updating subscription:', error);
    throw error;
  }
};

// Fetch subscriptions by branch ID
export const fetchSubscriptionsByBranch = async (branchId: number) => {
  const endpoint = `${API_CONFIG.ENDPOINTS.SUBSCRIPTIONS_BY_BRANCH}/${branchId}/simple`;
  const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.SUBSCRIPTIONS_BY_BRANCH));

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// Fetch trainers by branch ID
export const fetchTrainersByBranch = async (branchId: number) => {
  const endpoint = `${API_CONFIG.ENDPOINTS.TRAINERS_BY_BRANCH}/${branchId}`;
  const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.TRAINERS_BY_BRANCH));

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return response.json();
};

// Fetch all trainers (for dropdowns)
export const fetchAllTrainers = async () => {
  const endpoint = API_CONFIG.ENDPOINTS.TRAINERS;
  const url = buildApiUrl(endpoint);
  console.log('Fetching trainers from URL:', url);

  const response = await fetch(url, createFetchOptions('GET', undefined, true, endpoint));

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  console.log('Trainers API raw response:', data);

  // Return the entire response object which contains { statusCode, message, trainers }
  return data;
};

// Register member
export const registerMember = async (memberData: any) => {
  try {
    console.log('Register member API call with data:', memberData);

    // Ensure email field is handled properly
    if (memberData.user && (!memberData.user.email || memberData.user.email.trim() === '')) {
      // If email is empty, delete the field completely
      delete memberData.user.email;
      console.log('Email field removed from request because it was empty');
    }

    const endpoint = API_CONFIG.ENDPOINTS.MEMBERS_REGISTER;
    const url = buildApiUrl(endpoint);
    console.log('Register member URL:', url);

    const options = createFetchOptions('POST', memberData, true, endpoint);
    console.log('Register member options:', options);

    const response = await fetch(url, options);

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;

        // Return the error data with status code
        return {
          ...errorData,
          statusCode: response.status,
          message: errorData.message || `HTTP error! status: ${response.status}`
        };
      } catch (parseError) {
        // If not JSON, get as text
        const errorText = await response.text();
        console.error('API error response (Text):', errorText);
        errorMessage = `${errorMessage}, details: ${errorText}`;

        // Return an error object with status code
        return {
          statusCode: response.status,
          message: errorMessage
        };
      }
    }

    const result = await response.json();
    console.log('API register response:', result);

    return result;
  } catch (error) {
    console.error('Error registering member:', error);
    throw error;
  }
};

// Register existing member
export const registerExistingMember = async (memberData: any) => {
  try {
    console.log('Register existing member API call with data:', memberData);

    // Ensure email field is handled properly
    if (memberData.user && (!memberData.user.email || memberData.user.email.trim() === '')) {
      // If email is empty, delete the field completely
      delete memberData.user.email;
      console.log('Email field removed from request because it was empty');
    }

    const endpoint = API_CONFIG.ENDPOINTS.MEMBERS_REGISTER_EXISTING;
    const url = buildApiUrl(endpoint);
    console.log('Register existing member URL:', url);

    const options = createFetchOptions('POST', memberData, true, endpoint);
    console.log('Register existing member options:', options);

    const response = await fetch(url, options);

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;

        // Return the error data with status code
        return {
          ...errorData,
          statusCode: response.status,
          message: errorData.message || `HTTP error! status: ${response.status}`
        };
      } catch (parseError) {
        // If not JSON, get as text
        const errorText = await response.text();
        console.error('API error response (Text):', errorText);
        errorMessage = `${errorMessage}, details: ${errorText}`;

        // Return an error object with status code
        return {
          statusCode: response.status,
          message: errorMessage
        };
      }
    }

    const result = await response.json();
    console.log('API register existing member response:', result);

    return result;
  } catch (error) {
    console.error('Error registering existing member:', error);
    throw error;
  }
};



// Fetch member stats (total, new this month, pending dues)
export const fetchMemberStats = async () => {
  const url = API_CONFIG.ENDPOINTS.MEMBERS_STATS;
  const response = await fetch(buildApiUrl(url), createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.MEMBERS_STATS));

  // For 403 responses, return the JSON response
  if (response.status === 403) {
    const result = await response.json();
    console.log(`Member Stats API response (${response.status}):`, result);
    return result;
  }

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
};

// Fetch all members or members by branch with support for live updates
export const fetchMembers = async (branchId?: number, onUpdate?: (data: any) => void) => {
  // Use the /api/members/sp endpoint for fetching all members
  let url = API_CONFIG.ENDPOINTS.MEMBERS_SP;

  const response = await fetch(buildApiUrl(url), createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.MEMBERS_SP));

  // For 403 responses, we want to return the JSON response instead of throwing
  if (response.status === 403) {
    const result = await response.json();
    console.log(`Members API response (${response.status}):`, result);
    return result; // Return the JSON response with statusCode, message, and members array
  }

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const initialData = await response.json();

  // If an update callback is provided, set up polling for updates
  if (onUpdate) {
    // Keep track of last update timestamp or ID to fetch only new data
    let lastUpdateTimestamp = new Date().toISOString();

    // Function to poll for updates
    const pollForUpdates = async () => {
      try {
        // Add timestamp parameter to get only new data
        const updatedUrl = `${url}${url.includes('?') ? '&' : '?'}since=${encodeURIComponent(lastUpdateTimestamp)}`;
        const updateResponse = await fetch(buildApiUrl(updatedUrl), createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.MEMBERS_SP));

        if (updateResponse.ok) {
          const newData = await updateResponse.json();
          if (newData && (Array.isArray(newData) ? newData.length > 0 : Object.keys(newData).length > 0)) {
            // Update the timestamp to the current time
            lastUpdateTimestamp = new Date().toISOString();

            // Call the callback with new data
            onUpdate(newData);
          }
        }
      } catch (error) {
        console.error('Error polling for member updates:', error);
      }
    };

    // Start polling (every 30 seconds)
    const pollInterval = setInterval(pollForUpdates, 30000);

    // Return cleanup function
    return {
      data: initialData,
      stopPolling: () => clearInterval(pollInterval)
    };
  }

  return initialData;
};

// Filter members by status and membership type
export const filterMembers = async (filterData: {
  statuses: string[];
  membershipTypes: string[];
}) => {
  const response = await fetch(
    buildApiUrl(API_CONFIG.ENDPOINTS.MEMBERS_FILTER),
    createFetchOptions('POST', filterData, true, API_CONFIG.ENDPOINTS.MEMBERS_FILTER)
  );

  // For 403 responses, we want to return the JSON response instead of throwing
  if (response.status === 403) {
    const result = await response.json();
    console.log(`Filter Members API response (${response.status}):`, result);
    return result;
  }

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  return await response.json();
};

// Register a new trainer
export const registerTrainer = async (trainerData: {
  user: {
    fullName: string;
    email?: string; // Optional
    phoneNumber: string;
    dob?: string; // Optional
    gender: string;
    role: string;
    branchId: number;
  };
  trainerDetails: {
    specialization: string;
    experienceYears: number;
    certifications?: string[]; // Optional
  };
  availability?: Array<{ // Optional
    dayOfWeek: string;
    startTime: string;
    endTime: string;
  }>;
}) => {
  console.log('Register trainer API call with data:', trainerData);

  const endpoint = API_CONFIG.ENDPOINTS.TRAINERS_REGISTER;
  const response = await fetch(buildApiUrl(endpoint), createFetchOptions('POST', trainerData, true, endpoint));

  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;

    try {
      // Try to parse error response as JSON
      const errorData = await response.json();
      console.error('API error response (JSON):', errorData);
      errorMessage = errorData.message || errorMessage;
    } catch (parseError) {
      // If not JSON, get as text
      const errorText = await response.text();
      console.error('API error response (Text):', errorText);
      errorMessage = `${errorMessage}, details: ${errorText}`;
    }

    throw new Error(errorMessage);
  }

  const result = await response.json();
  console.log('API register trainer response:', result);

  return result;
};

// Register a new staff member
export const registerStaff = async (staffData: {
  user: {
    fullName: string;
    email?: string; // Optional
    phoneNumber: string;
    dob?: string; // Optional
    gender: string;
    role: string;
    branchId: number;
  };
  staffDetails: {
    roleTitle: string;
  };
  availability?: Array<{ // Optional
    dayOfWeek: string;
    startTime: string;
    endTime: string;
  }>;
}) => {
  console.log('Register staff API call with data:', staffData);

  const endpoint = API_CONFIG.ENDPOINTS.STAFF_REGISTER;
  const response = await fetch(buildApiUrl(endpoint), createFetchOptions('POST', staffData, true, endpoint));

  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;

    try {
      // Try to parse error response as JSON
      const errorData = await response.json();
      console.error('API error response (JSON):', errorData);
      errorMessage = errorData.message || errorMessage;
    } catch (parseError) {
      // If not JSON, get as text
      const errorText = await response.text();
      console.error('API error response (Text):', errorText);
      errorMessage = `${errorMessage}, details: ${errorText}`;
    }

    throw new Error(errorMessage);
  }

  const result = await response.json();
  console.log('API register staff response:', result);

  return result;
};

// Fetch member details by ID
export const fetchMemberById = async (memberId: number) => {
  try {
    const endpoint = `${API_CONFIG.ENDPOINTS.MEMBERS}/${memberId}`;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.MEMBERS)
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('Member API response raw data:', data);

    // Return the data directly, not wrapped in a data property
    return data;
  } catch (error) {
    console.error('Error fetching member by ID:', error);
    throw error;
  }
};

// Update member details or get member details if getOnly is true
export const updateMember = async (memberId: number, updateData: any, getOnly: boolean = false) => {
  try {
    console.log(`Making ${getOnly ? 'GET' : 'PUT'} request to update member ${memberId} with data:`, updateData);

    // Handle empty email field just like in register member
    if (!getOnly && updateData && updateData.email === '') {
      delete updateData.email;
      console.log('Empty email field removed from update request');
    }

    // Same for phone field - if it's empty, remove it
    if (!getOnly && updateData && updateData.phone === '') {
      delete updateData.phone;
      console.log('Empty phone field removed from update request');
    }

    const endpoint = `${API_CONFIG.ENDPOINTS.MEMBERS}/${memberId}`;
    const url = buildApiUrl(endpoint);
    console.log('Request URL:', url);

    const options = createFetchOptions(getOnly ? 'GET' : 'PUT', getOnly ? undefined : updateData, true, API_CONFIG.ENDPOINTS.MEMBERS);
    console.log('Request options:', options);

    const response = await fetch(url, options);

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;

        // Return the error data with status code
        return {
          ...errorData,
          statusCode: response.status,
          message: errorData.message || `HTTP error! status: ${response.status}`
        };
      } catch (parseError) {
        // If not JSON, get as text
        const errorText = await response.text();
        console.error('API error response (Text):', errorText);
        errorMessage = `${errorMessage}, details: ${errorText}`;

        // Return an error object with status code
        return {
          statusCode: response.status,
          message: errorMessage
        };
      }
    }

    const result = await response.json();
    console.log('API update response:', result);

    return result;
  } catch (error) {
    console.error('Error updating member:', error);
    throw error;
  }
};

// Set up live member updates with background rendering
export const setupLiveMemberUpdates = (branchId: number | undefined, onInitialLoad: (data: any) => void, onNewData: (data: any) => void) => {
  // Initial members fetch
  let isInitialFetch = true;
  let pendingUpdates: any[] = [];
  let membersList: any[] = [];

  const handleUpdates = (newData: any) => {
    if (isInitialFetch) {
      // This is the first load, render it immediately
      membersList = Array.isArray(newData) ? newData : [];
      isInitialFetch = false;
      onInitialLoad(membersList);
    } else {
      // These are updates, store them in pending updates
      const updates = Array.isArray(newData) ? newData : [newData];
      pendingUpdates = [...pendingUpdates, ...updates];

      // Merge updates with current data in background
      const updatedList = [...membersList];

      // Process updates: either add new members or update existing ones
      for (const update of updates) {
        const existingIndex = updatedList.findIndex(member => member.id === update.id);

        if (existingIndex >= 0) {
          // Update existing member
          updatedList[existingIndex] = { ...updatedList[existingIndex], ...update };
        } else {
          // Add new member
          updatedList.push(update);
        }
      }

      // Update our internal list
      membersList = updatedList;

      // Notify component about new data
      onNewData({
        fullList: membersList,
        updates: pendingUpdates
      });

      // Clear pending updates after processing
      pendingUpdates = [];
    }
  };

  // Start fetching with update handling
  const { stopPolling } = fetchMembers(branchId, handleUpdates) as any;

  // Return cleanup function
  return {
    stopUpdates: stopPolling
  };
};

// Fetch all staff members
export const fetchStaff = async (branchId?: number) => {
  try {
    let url = API_CONFIG.ENDPOINTS.STAFF;
    if (branchId) {
      url = `${url}?branchId=${branchId}`;
    }

    console.log('Fetching staff from URL:', buildApiUrl(url));

    const response = await fetch(buildApiUrl(url), createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.STAFF));

    // For 404 responses, we want to return the JSON response instead of throwing
    if (response.status === 404) {
      const result = await response.json();
      console.log('Staff API response (404):', result);
      return result; // Return the JSON response with statusCode, message, and empty staff array
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log('Staff API response:', result);

    return result;
  } catch (error) {
    console.error('Error fetching staff:', error);
    throw error;
  }
};

// Fetch trainers details from new API endpoint
export const fetchTrainersDetails = async () => {
  try {
    const endpoint = API_CONFIG.ENDPOINTS.TRAINERS_DETAILS;
    const url = buildApiUrl(endpoint);
    console.log('Fetching trainers details from URL:', url);

    const response = await fetch(url, createFetchOptions('GET', undefined, true, endpoint));

    // For 404 responses, we want to return the JSON response instead of throwing
    if (response.status === 404) {
      const result = await response.json();
      console.log('Trainers details API response (404):', result);
      return result; // Return the JSON response with statusCode, message, and empty trainers array
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log('Trainers details API response:', result);

    return result;
  } catch (error) {
    console.error('Error fetching trainers details:', error);
    throw error;
  }
};

// Update trainer details by ID
export const updateTrainer = async (trainerId: number, updateData: {
  fullName?: string;
  email?: string;
  phone?: string;
  specialty?: string;
  experience?: string;
  certifications?: string;
  status?: string;
  branchId?: number;
  availability?: Array<{
    dayOfWeek: string;
    startTime: string;
    endTime: string;
  }>;
}) => {
  try {
    console.log('Update trainer API call with data:', updateData);

    // Clean up the data - remove empty fields
    const cleanedData: any = {};

    // Only include non-empty fields
    Object.entries(updateData).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        cleanedData[key] = value;
      }
    });

    const endpoint = `/api/trainers/${trainerId}`;
    const url = buildApiUrl(endpoint);
    console.log('Update trainer URL:', url);

    const options = createFetchOptions('PUT', cleanedData, true, '/api/trainers');
    console.log('Update trainer options:', options);

    const response = await fetch(url, options);

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        // If not JSON, get as text
        const errorText = await response.text();
        console.error('API error response (Text):', errorText);
        errorMessage = `${errorMessage}, details: ${errorText}`;
      }

      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('API update trainer response:', result);

    return result;
  } catch (error) {
    console.error('Error updating trainer:', error);
    throw error;
  }
};
// Update staff details by ID
export const updateStaff = async (staffId: number, updateData: {
  fullName?: string;
  branchId?: number;
  roleTitle?: string;
  email?: string;
  gender?: string;
  dob?: string;
  phone?: string;
  joinDate?: string;
  status?: string;
  availability?: Array<{
    dayOfWeek: string;
    startTime: string;
    endTime: string;
  }>;
}) => {
  try {
    // Clean up the data - but keep email even if empty
    const cleanedData: any = {};
    Object.entries(updateData).forEach(([key, value]) => {
      // Always include email field even if empty
      if (key === 'email') {
        cleanedData[key] = value;
      }
      // For other fields, only include non-empty values
      else if (value !== '' && value !== null && value !== undefined) {
        // Check if this is a date field
        if (key === 'dob' || key === 'joinDate') {
          // Ensure dates are in YYYY-MM-DD format
          if (typeof value === 'string' && value.trim() !== '') {
            try {
              // If already in YYYY-MM-DD format, use as is
              if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                cleanedData[key] = value;
              } else {
                // Convert date to YYYY-MM-DD format
                const date = new Date(value);
                if (!isNaN(date.getTime())) {
                  cleanedData[key] = date.toISOString().split('T')[0];
                } else {
                  // If date is invalid, don't include it
                  console.warn(`Invalid date format for ${key}: ${value}`);
                }
              }
            } catch (error) {
              console.error(`Error formatting date for ${key}:`, error);
            }
          }
        } else {
          cleanedData[key] = value;
        }
      }
    });
    // Log the cleaned data for debugging
    console.log('Staff update - Data being sent to API after cleaning:', cleanedData);

    // Explicitly log branchId to verify it's included
    if (cleanedData.branchId !== undefined) {
      console.log('Staff update - Confirmed branchId is included:', cleanedData.branchId);
    } else {
      console.warn('Staff update - Warning: branchId is missing from update data!');
    }

    const endpoint = `/api/staff/${staffId}`;
    const url = buildApiUrl(endpoint);
    const options = createFetchOptions('PUT', cleanedData, true, '/api/staff');
    const response = await fetch(url, options);
    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;
      try {
        const errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        const errorText = await response.text();
        errorMessage = `${errorMessage}, details: ${errorText}`;
      }
      throw new Error(errorMessage);
    }
    const result = await response.json();
    return result;
  } catch (error) {
    throw error;
  }
};

// Create a new exercise plan
export const createExercisePlan = async (exerciseData: {
  name: string;
  setsCount: number;
  repsCount: number;
  rest: string;
  emojiNumber: number;
}) => {
  try {
    // Ensure data is in the correct format
    const formattedData = {
      name: exerciseData.name,
      setsCount: Number(exerciseData.setsCount), // Ensure it's a number
      repsCount: Number(exerciseData.repsCount), // Ensure it's a number
      rest: exerciseData.rest,
      emojiNumber: Number(exerciseData.emojiNumber) // Ensure it's a number
    };

    console.log('Creating exercise plan with data:', formattedData);

    const endpoint = API_CONFIG.ENDPOINTS.EXERCISE_PLANS;
    const url = buildApiUrl(endpoint);
    console.log('Using URL:', url);

    const options = createFetchOptions('POST', formattedData, true, endpoint);
    const response = await fetch(url, options);

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      // Handle 502 Bad Gateway errors specifically
      if (response.status === 502) {
        console.error('Received 502 Bad Gateway error. Server might be down or unreachable.');

        // Try with a fallback URL (localhost) if we're currently using a remote URL
        if (API_CONFIG.BASE_URL.includes('fitness.tigerjeshy.live')) {
          console.log('Trying with local fallback URL...');
          const fallbackUrl = 'http://localhost:8081' + API_CONFIG.ENDPOINTS.EXERCISE_PLANS;
          const fallbackResponse = await fetch(fallbackUrl, options);

          if (fallbackResponse.ok) {
            const result = await fallbackResponse.json();
            console.log('API create exercise plan response from fallback:', result);
            return result;
          }
        }

        errorMessage = 'Server is currently unavailable. Please try again later.';
        throw new Error(errorMessage);
      }

      // For other errors, try to get more information
      // First clone the response before trying to read the body
      const responseClone = response.clone();
      let responseBodyHandled = false;

      try {
        const errorData = await responseClone.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;
        responseBodyHandled = true;
      } catch (jsonError) {
        // If JSON parsing fails, try to get the text
        if (!responseBodyHandled) {
          try {
            const errorText = await response.text();
            if (errorText) {
              console.error('API error response (Text):', errorText);
              errorMessage = `${errorMessage}, details: ${errorText.substring(0, 200)}...`;
              responseBodyHandled = true;
            }
          } catch (textError) {
            // If we can't get the text either, just use the status
            console.error('Could not read response body:', textError);
          }
        }
      }

      throw new Error(errorMessage);
    }

    // Parse the successful response
    try {
      const result = await response.json();
      console.log('API create exercise plan response:', result);
      return result;
    } catch (parseError) {
      console.error('Error parsing successful response:', parseError);
      // Return a default success response if we can't parse the JSON
      return {
        statusCode: 201,
        message: "Exercise plan created successfully"
      };
    }
  } catch (error) {
    console.error('Error creating exercise plan:', error);
    throw error;
  }
};

// Fetch all exercise plans
export const fetchExercisePlans = async () => {
  try {
    const endpoint = API_CONFIG.ENDPOINTS.EXERCISE_PLANS;
    const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, endpoint));

    // For 404 responses, we want to return the JSON response instead of throwing
    if (response.status === 404) {
      const result = await response.json();
      console.log('Exercise Plans API response (404):', result);
      return result; // Return the JSON response with statusCode, message, and empty array
    }

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const result = await response.json();
    console.log('Exercise Plans API response:', result);

    return result;
  } catch (error) {
    console.error('Error fetching exercise plans:', error);
    throw error;
  }
};

// Update an existing exercise plan
export const updateExercisePlan = async (
  exerciseId: number,
  exerciseData: {
    name?: string;
    setsCount?: number;
    repsCount?: number;
    rest?: string;
    emojiNumber?: number;
  }
) => {
  try {
    console.log(`Updating exercise plan ${exerciseId} with data:`, exerciseData);

    const endpoint = `${API_CONFIG.ENDPOINTS.EXERCISE_PLANS}/${exerciseId}`;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('PUT', exerciseData, true, API_CONFIG.ENDPOINTS.EXERCISE_PLANS)
    );

    // Clone the response for potential error handling
    const responseClone = response.clone();

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON using the cloned response
        const errorData = await responseClone.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        // If not JSON, get as text
        try {
          const errorText = await responseClone.text();
          console.error('API error response (Text):', errorText);
          errorMessage = `${errorMessage}, details: ${errorText}`;
        } catch (textError) {
          console.error('Could not read response body:', textError);
        }
      }

      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('API update exercise plan response:', result);

    return result;
  } catch (error) {
    console.error('Error updating exercise plan:', error);
    throw error;
  }
};

// Delete an exercise plan
export const deleteExercisePlan = async (exerciseId: number) => {
  try {
    console.log(`Deleting exercise plan ${exerciseId}`);

    const endpoint = `${API_CONFIG.ENDPOINTS.EXERCISE_PLANS}/${exerciseId}`;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('DELETE', undefined, true, API_CONFIG.ENDPOINTS.EXERCISE_PLANS)
    );

    // Clone the response for potential error handling
    const responseClone = response.clone();

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON using the cloned response
        const errorData = await responseClone.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        // If not JSON, get as text
        try {
          const errorText = await responseClone.text();
          console.error('API error response (Text):', errorText);
          errorMessage = `${errorMessage}, details: ${errorText}`;
        } catch (textError) {
          console.error('Could not read response body:', textError);
        }
      }

      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('API delete exercise plan response:', result);

    return result;
  } catch (error) {
    console.error('Error deleting exercise plan:', error);
    throw error;
  }
};

// Create a new workout plan
export const createWorkoutPlan = async (workoutPlanData: {
  name: string;
  description: string;
  categoryName: string;
  difficulty: string;
  duration: string;
  trainerId: number;
  equipment?: string;
  muscles?: string;
  exercisePlanIds: number[];
}) => {
  try {
    console.log('Creating workout plan with data:', workoutPlanData);

    const endpoint = API_CONFIG.ENDPOINTS.WORKOUT_PLANS;
    const url = buildApiUrl(endpoint);
    console.log('Using URL for workout plan creation:', url);

    const options = createFetchOptions('POST', workoutPlanData, true, endpoint);
    const response = await fetch(url, options);

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      // Handle 502 Bad Gateway errors specifically
      if (response.status === 502) {
        console.error('Received 502 Bad Gateway error. Server might be down or unreachable.');
        errorMessage = 'Server is currently unavailable. Please try again later.';
        throw new Error(errorMessage);
      }

      // For other errors, try to get more information
      try {
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;
      } catch (jsonError) {
        // If JSON parsing fails, try to get the text
        try {
          const errorText = await response.text();
          console.error('API error response (Text):', errorText);
          errorMessage = `${errorMessage}, details: ${errorText.substring(0, 200)}...`;
        } catch (textError) {
          console.error('Could not read response body:', textError);
        }
      }

      throw new Error(errorMessage);
    }

    // Parse the successful response
    const result = await response.json();
    console.log('API create workout plan response:', result);
    return result;
  } catch (error) {
    console.error('Error creating workout plan:', error);
    throw error;
  }
};

/**
 * Fetches all exercises for a specific workout plan
 * @param workoutPlanId The ID of the workout plan to fetch exercises for
 */
// Update an existing workout plan
export const updateWorkoutPlan = async (
  workoutPlanId: number,
  workoutPlanData: {
    name: string;
    description: string;
    categoryName: string;
    difficulty: string;
    duration: string;
    trainerId: number;
    equipment?: string;
    muscles?: string;
    exercisePlanIds: number[];
  }
) => {
  try {
    console.log(`Updating workout plan ${workoutPlanId} with data:`, workoutPlanData);

    const endpoint = `${API_CONFIG.ENDPOINTS.WORKOUT_PLANS}/${workoutPlanId}`;
    const url = buildApiUrl(endpoint);
    console.log('Using URL for workout plan update:', url);

    const options = createFetchOptions('PUT', workoutPlanData, true, API_CONFIG.ENDPOINTS.WORKOUT_PLANS);
    const response = await fetch(url, options);

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      // Handle 502 Bad Gateway errors specifically
      if (response.status === 502) {
        console.error('Received 502 Bad Gateway error. Server might be down or unreachable.');
        errorMessage = 'Server is currently unavailable. Please try again later.';
        throw new Error(errorMessage);
      }

      // For other errors, try to get more information
      try {
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;
      } catch (jsonError) {
        // If JSON parsing fails, try to get the text
        try {
          const errorText = await response.text();
          console.error('API error response (Text):', errorText);
          errorMessage = `${errorMessage}, details: ${errorText.substring(0, 200)}...`;
        } catch (textError) {
          console.error('Could not read response body:', textError);
        }
      }

      throw new Error(errorMessage);
    }

    // Parse the successful response
    const data = await response.json();
    console.log('Workout plan update API response:', data);
    return data;
  } catch (error) {
    console.error('Error updating workout plan:', error);
    throw error;
  }
};

export const fetchWorkoutPlanExercises = async (workoutPlanId: number) => {
  try {
    console.log(`Fetching exercises for workout plan ${workoutPlanId}`);

    const endpoint = `${API_CONFIG.ENDPOINTS.WORKOUT_PLANS}/${workoutPlanId}/exercises`;
    const url = buildApiUrl(endpoint);

    const response = await fetch(url, createFetchOptions('GET', undefined, true, API_CONFIG.ENDPOINTS.WORKOUT_PLANS));

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      // Handle 502 Bad Gateway errors specifically
      if (response.status === 502) {
        console.error('Received 502 Bad Gateway error. Server might be down or unreachable.');
        errorMessage = 'Server is currently unavailable. Please try again later.';
        throw new Error(errorMessage);
      }

      throw new Error(errorMessage);
    }

    // Parse the successful response
    const result = await response.json();
    console.log(`Workout plan ${workoutPlanId} exercises API response:`, result);
    return result;
  } catch (error) {
    console.error(`Error fetching exercises for workout plan ${workoutPlanId}:`, error);
    throw error;
  }
};

// Fetch upcoming subscriptions for a specific member
export const fetchUpcomingSubscriptionsByMember = async (memberId: number) => {
  try {
    const endpoint = `${API_CONFIG.ENDPOINTS.MEMBER_UPCOMING_SUBSCRIPTIONS}/${memberId}/upcoming-subscriptions`;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('GET', undefined, true, endpoint)
    );

    if (!response.ok) {
      throw new Error(`Error fetching upcoming subscriptions: ${response.status}`);
    }

    const data = await response.json();
    console.log('Upcoming subscriptions API response:', data);

    // The API returns the array directly
    return {
      status: 200,
      message: 'Upcoming subscriptions retrieved successfully',
      upcomingSubscriptions: Array.isArray(data) ? data : []
    };
  } catch (error) {
    console.error('Failed to fetch upcoming subscriptions:', error);
    // Return fallback data with error indication
    return {
      status: 500,
      message: 'Failed to load upcoming subscriptions. Please try again.',
      upcomingSubscriptions: []
    };
  }
};

// Purchase additional subscription
export const purchaseAdditionalSubscription = async (subscriptionData: {
  memberId: number;
  branchId: number;
  subscriptionId: number;
  paymentMethod: string;
  paymentReceived: number;
  notes?: string;
}) => {
  try {
    console.log('Purchasing additional subscription with data:', subscriptionData);

    const endpoint = API_CONFIG.ENDPOINTS.ADDITIONAL_SUBSCRIPTIONS_PURCHASE;
    const response = await fetch(
      buildApiUrl(endpoint),
      createFetchOptions('POST', subscriptionData, true, endpoint)
    );

    if (!response.ok) {
      let errorMessage = `HTTP error! status: ${response.status}`;

      try {
        // Try to parse error response as JSON
        const errorData = await response.json();
        console.error('API error response (JSON):', errorData);
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        // If not JSON, get as text
        const errorText = await response.text();
        console.error('API error response (Text):', errorText);
        errorMessage = `${errorMessage}, details: ${errorText}`;
      }

      throw new Error(errorMessage);
    }

    const result = await response.json();
    console.log('API purchase additional subscription response:', result);

    // Notify revenue refresh after successful subscription purchase
    notifyRevenueRefresh();

    return result;
  } catch (error) {
    console.error('Error purchasing additional subscription:', error);
    throw error;
  }
};

// Reports API Functions

// Fetch member counts report
export const fetchMemberCountsReport = async () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.REPORTS_MEMBER_COUNTS}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('API member counts report response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching member counts report:', error);
    throw error;
  }
};

// Fetch payment/transaction reports
export const fetchPaymentReports = async () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.REPORTS_TRANSACTIONS}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('API payment reports response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching payment reports:', error);
    throw error;
  }
};

// Fetch membership reports
export const fetchMembershipReports = async () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.REPORTS_MEMBERSHIP}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('API membership reports response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching membership reports:', error);
    throw error;
  }
};

// Fetch dashboard stats
export const fetchDashboardStats = async () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DASHBOARD_STATS}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('API dashboard stats response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    throw error;
  }
};

// Fetch current month birthdays
export const fetchCurrentMonthBirthdays = async () => {
  try {
    const token = getAuthToken();
    if (!token) {
      throw new Error('Authentication token is required');
    }

    const endpoint = API_CONFIG.ENDPOINTS.BIRTHDAYS_CURRENT_MONTH;
    const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, endpoint));

    if (!response.ok) {
      throw new Error(`Error fetching birthdays: ${response.status}`);
    }

    const data = await response.json();
    console.log('Birthdays API response:', data);
    return data;
  } catch (error) {
    console.error('Failed to fetch birthdays:', error);
    throw error;
  }
};

// Fetch dashboard revenue stats
export const fetchDashboardRevenue = async () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DASHBOARD_REVENUE}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('API dashboard revenue response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching dashboard revenue:', error);
    throw error;
  }
};

// Fetch dashboard summary stats (for Payments cards)
export const fetchDashboardSummary = async () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.DASHBOARD_SUMMARY}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    console.log('API dashboard summary response:', data);
    return data;
  } catch (error) {
    console.error('Error fetching dashboard summary:', error);
    throw error;
  }
};

// Fetch all users with wallet data (Admin)
export const fetchAllUsersWithWallet = async () => {
  try {
    const endpoint = API_CONFIG.ENDPOINTS.WALLET_ADMIN_USERS;
    const response = await fetch(buildApiUrl(endpoint), createFetchOptions('GET', undefined, true, endpoint));

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching wallet users:', error);
    throw error;
  }
};
