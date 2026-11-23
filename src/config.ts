// API Configuration
export const API_CONFIG = {
  // Use proxy path for development, full URL for production
  BASE_URL: '', // localhost:8080 //fitness.tigerjeshy.live
  ENDPOINTS: {
    LOGIN: '/api/developer/login',
    GYMS: '/api/gyms',
    BRANCHES: '/api/branches',
    MEMBERS: '/api/members',
    MEMBERS_REGISTER: '/api/members/register',
    SUBSCRIPTIONS_BY_BRANCH: '/api/subscriptions/branch',
    TRAINERS_BY_BRANCH: '/api/trainers/branch',
    TRAINERS_REGISTER: '/api/trainers/register',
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

// Helper function to create standardized fetch options with CORS
export const createFetchOptions = (method: string = 'GET', body?: any, includeAuth: boolean = true): RequestInit => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    // Allow requests from specified origins
    'Access-Control-Allow-Origin': API_CONFIG.CORS.ALLOWED_ORIGINS.join(', '),
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization',
  };

  // Add authorization header if token exists and auth is required
  if (includeAuth) {
    const token = getAuthToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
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

// API Functions for GymUsers component

// Fetch branches (simple)
export const fetchBranches = async () => {
  const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.BRANCHES), createFetchOptions('GET'));
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return response.json();
};

// Fetch subscriptions by branch ID
export const fetchSubscriptionsByBranch = async (branchId: number) => {
  const response = await fetch(buildApiUrl(`${API_CONFIG.ENDPOINTS.SUBSCRIPTIONS_BY_BRANCH}/${branchId}/simple`), createFetchOptions('GET'));
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return response.json();
};

// Fetch trainers by branch ID
export const fetchTrainersByBranch = async (branchId: number) => {
  const response = await fetch(buildApiUrl(`${API_CONFIG.ENDPOINTS.TRAINERS_BY_BRANCH}/${branchId}`), createFetchOptions('GET'));
  
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  
  return response.json();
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
    
    const url = buildApiUrl(API_CONFIG.ENDPOINTS.MEMBERS_REGISTER);
    console.log('Register member URL:', url);
    
    const options = createFetchOptions('POST', memberData);
    console.log('Register member options:', options);
    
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
    console.log('API register response:', result);
    
    return result;
  } catch (error) {
    console.error('Error registering member:', error);
    throw error;
  }
};

// Fetch all members or members by branch with support for live updates
export const fetchMembers = async (branchId?: number, onUpdate?: (data: any) => void) => {
  let url = API_CONFIG.ENDPOINTS.MEMBERS;
  if (branchId) {
    url = `${url}?branchId=${branchId}`;
  }
  
  const response = await fetch(buildApiUrl(url), createFetchOptions('GET'));
  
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
        const updateResponse = await fetch(buildApiUrl(updatedUrl), createFetchOptions('GET'));
        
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
  
  const response = await fetch(buildApiUrl(API_CONFIG.ENDPOINTS.TRAINERS_REGISTER), createFetchOptions('POST', trainerData));
  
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

// Fetch member details by ID
export const fetchMemberById = async (memberId: number) => {
  try {
    const response = await fetch(
      buildApiUrl(`${API_CONFIG.ENDPOINTS.MEMBERS}/${memberId}`),
      createFetchOptions('GET')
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
    
    const url = buildApiUrl(`${API_CONFIG.ENDPOINTS.MEMBERS}/${memberId}`);
    console.log('Request URL:', url);
    
    const options = createFetchOptions(getOnly ? 'GET' : 'PUT', getOnly ? undefined : updateData);
    console.log('Request options:', options);
    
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