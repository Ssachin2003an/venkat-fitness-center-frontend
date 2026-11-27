import React, { useState, useEffect } from 'react';
import { Search, Plus, Edit, Eye, User, Phone, Mail, Calendar, Clock, Award, MapPin, UserCheck, Settings, Filter, Users } from 'lucide-react';
import { registerTrainer, registerStaff, fetchBranches, fetchStaff, fetchTrainersDetails, updateTrainer, updateStaff, subscribeToBranchRefresh } from '../utils/apiConfig';
import Toast from './ui/Toast';
import CustomCalendar from './ui/CustomCalendar';
import AccessDenied from './ui/AccessDenied';

// Function to get branch ID by name
const getBranchIdByName = (branchName: string, branchList: Array<{ id: number, name: string }>): number | undefined => {
  const branch = branchList.find(b => b.name === branchName);
  return branch ? branch.id : undefined;
};

// Interface definition for props
interface TrainersProps {
  selectedBranch?: string;
  accessibleBranchesCount?: number;
  onAccessibleBranchesChange?: (accessibleBranches: string[]) => void;
  onAccessDeniedChange?: (isAccessDenied: boolean) => void;
}

const Trainers: React.FC<TrainersProps> = ({ 
  selectedBranch = 'All Branches',
  accessibleBranchesCount = 0,
  onAccessibleBranchesChange,
  onAccessDeniedChange 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTrainer, setSelectedTrainer] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTrainer, setEditTrainer] = useState<any>(null);
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [showEditStaffModal, setShowEditStaffModal] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  const [editStaff, setEditStaff] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'trainers' | 'staff'>('trainers');

  // Staff state management
  const [staffMembers, setStaffMembers] = useState<any[]>([]);
  const [isLoadingStaff, setIsLoadingStaff] = useState(false);

  // Trainers state management
  const [trainersData, setTrainersData] = useState<any[]>([]);
  const [isLoadingTrainers, setIsLoadingTrainers] = useState(false);

  // Pre-loading state
  const [isPreloadingData, setIsPreloadingData] = useState(true);
  const [dataPreloaded, setDataPreloaded] = useState(false);

  // Branch state
  const [branches, setBranches] = useState<Array<{ id: number, name: string, status: string }>>([]);
  const [isLoadingBranches, setIsLoadingBranches] = useState(false);

  // Loading states for save operations
  const [isSavingStaff, setIsSavingStaff] = useState(false);
  const [isSavingTrainer, setIsSavingTrainer] = useState(false);
  const [isSavingStaffEdit, setIsSavingStaffEdit] = useState(false);
  const [isSavingTrainerEdit, setIsSavingTrainerEdit] = useState(false);

  // Access denied state
  const [isAccessDenied, setIsAccessDenied] = useState(false);
  const [accessDeniedMessage, setAccessDeniedMessage] = useState('');

  // Toast state
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');
  const [showToast, setShowToast] = useState(false);
  const [selectedSpecialty, setSelectedSpecialty] = useState('All Specialties');
  const [selectedRole, setSelectedRole] = useState('All Roles');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [selectedBranchState, setSelectedBranchState] = useState('All Branches');
  const [selectedExperienceRange, setSelectedExperienceRange] = useState('All Experience');
  const [selectedAvailabilityDays, setSelectedAvailabilityDays] = useState('All Days');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    phone: '',
    role: '',
    dob: '',
    gender: 'Male',
    availability: {
      monday: { selected: false, startTime: '09:00', endTime: '17:00' },
      tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
      friday: { selected: false, startTime: '09:00', endTime: '17:00' },
      saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
      sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
    },
    branch: '' // Will be populated from the API when branches are fetched
  });
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTrainer, setNewTrainer] = useState({
    name: '',
    email: '',
    phone: '',
    specialty: 'Strength Training',
    experience: '',
    dob: '',
    gender: 'Male',
    certifications: '' as string | string[],
    availability: {
      monday: { selected: false, startTime: '09:00', endTime: '17:00' },
      tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
      friday: { selected: false, startTime: '09:00', endTime: '17:00' },
      saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
      sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
    },
    branch: '' // Will be populated from the API when branches are fetched
  });

  // Fetch branches on component mount
  useEffect(() => {
    const loadBranches = async () => {
      console.log('Starting to fetch branches for trainer modal...');
      setIsLoadingBranches(true);
      try {
        const response = await fetchBranches();
        console.log('Branches API response:', response);

        // Check for a 404 "No branches found" response, which we'll treat silently
        if (response.statusCode === 404 && response.message && response.message.toLowerCase().includes('no branches found')) {
          console.log('No branches found. Setting empty array.');
          setBranches([]);
        } else if (response.statusCode === 200 && Array.isArray(response.branches)) {
          console.log('Raw branches data:', response.branches);

          // Filter for active branches only (where isActive is true)
          const activeBranches = response.branches.filter((branch: any) =>
            branch && branch.isActive === true
          );

          console.log('Filtered active branches (isActive = true):', activeBranches);
          setBranches(activeBranches);

          // If there are branches available, set the first one as default for the new trainer
          if (activeBranches.length > 0) {
            console.log('Setting default branch for new trainer:', activeBranches[0].name);
            setNewTrainer(prev => ({
              ...prev,
              branch: activeBranches[0].name
            }));
          } else {
            console.log('No active branches found (isActive = true)');
          }
        } else {
          // Handle API failure - set empty branches array
          console.error('API response format invalid:', response);
          setBranches([]);
          setToastMessage('Failed to load branches. Please try again.');
          setToastType('error');
          setShowToast(true);
          console.error('Failed to fetch branches:', response.message);
        }
      } catch (error) {
        // Check if this is a 404 "No branches found" error that we want to handle silently
        const errorMessage = error?.toString() || '';
        if (errorMessage.includes('404') && errorMessage.toLowerCase().includes('branches')) {
          console.log('No branches found. Setting empty array.');
          setBranches([]);
        } else {
          // Handle error - set empty branches array and show toast for other errors
          console.error('Exception while fetching branches:', error);
          setBranches([]);
          setToastMessage('Failed to load branches. Please check your connection.');
          setToastType('error');
          setShowToast(true);
          console.error('Error fetching branches:', error);
        }
      } finally {
        console.log('Finished fetching branches, setting loading to false');
        setIsLoadingBranches(false);
      }
    };

    loadBranches();
  }, []);

  // Add an effect to reload branches when edit modal is opened
  useEffect(() => {
    // Only run this when showEditModal is true
    if (showEditModal) {
      const reloadBranches = async () => {
        console.log('Reloading branches for edit modal...');
        try {
          const response = await fetchBranches();
          // Check for a 404 "No branches found" response, which we'll treat silently
          if (response.statusCode === 404 && response.message && response.message.toLowerCase().includes('no branches found')) {
            console.log('No branches found during edit modal reload. Setting empty array.');
            setBranches([]);
          } else if (response.statusCode === 200 && Array.isArray(response.branches)) {
            console.log('Branches reloaded for edit modal:', response.branches);
            // Filter for active branches only
            const activeBranches = response.branches.filter((branch: any) =>
              branch && branch.isActive === true
            );
            setBranches(activeBranches);
          }
        } catch (error) {
          // Check if this is a 404 "No branches found" error that we want to handle silently
          const errorMessage = error?.toString() || '';
          if (!(errorMessage.includes('404') && errorMessage.toLowerCase().includes('branches'))) {
            console.error('Error reloading branches for edit modal:', error);
          } else {
            console.log('No branches found during edit modal reload (404 error). Setting empty array.');
            setBranches([]);
          }
        }
      };

      reloadBranches();
    }
  }, [showEditModal]);

  // Fetch staff data function
  const loadStaffData = async (branchId?: number) => {
    console.log('Starting to fetch staff data...');
    setIsLoadingStaff(true);
    try {
      const response = await fetchStaff(branchId);
      console.log('Staff API response:', response);

      // Check for access denied response (403)
      if (response.statusCode === 403) {
        console.log('Access denied response received for staff');
        setIsAccessDenied(true);
        setAccessDeniedMessage(response.message || 'Access denied. You don\'t have permission to view staff.');
        setStaffMembers([]);
        onAccessDeniedChange?.(true);
        return;
      }
      
      // Reset access denied state if we get a successful response
      setIsAccessDenied(false);
      setAccessDeniedMessage('');
      onAccessDeniedChange?.(false);

      // Check for a 404 "No trainers found" response, which we'll treat silently
      if (response.statusCode === 404 && response.message === "No trainers found") {
        console.log('No staff found. Setting empty array.');
        setStaffMembers([]);
        onAccessibleBranchesChange?.([]);
      } else if (response.statusCode === 200 && Array.isArray(response.staff)) {
        // Log raw staff data to verify branchId is coming from API
        console.log('Raw staff data from API (first item):', response.staff[0]);

        // Map the API response to match our component structure
        const mappedStaff = response.staff.map((staffMember: any) => {
          // Format availability for display
          let availabilityStr = 'Not Available';
          if (staffMember.availability && Array.isArray(staffMember.availability)) {
            // Function to convert full day names to 3-letter abbreviations
            const getDayAbbr = (dayName: string) => {
              const dayMap: { [key: string]: string } = {
                'MONDAY': 'Mon',
                'TUESDAY': 'Tue',
                'WEDNESDAY': 'Wed',
                'THURSDAY': 'Thu',
                'FRIDAY': 'Fri',
                'SATURDAY': 'Sat',
                'SUNDAY': 'Sun'
              };
              return dayMap[dayName.toUpperCase()] || dayName.substring(0, 3);
            };

            const days = staffMember.availability.map((avail: any) =>
              `${getDayAbbr(avail.dayOfWeek)}: ${avail.startTime}-${avail.endTime}`
            ).join(', ');
            availabilityStr = days;
          }

          // Generate avatar from name
          const nameParts = staffMember.name.split(' ');
          const avatar = nameParts.length >= 2
            ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
            : staffMember.name.substring(0, 2).toUpperCase();

          return {
            id: staffMember.userId,
            name: staffMember.name,
            email: staffMember.email || '',
            phone: staffMember.phoneNumber,
            role: staffMember.roleTitle,
            availability: availabilityStr,
            // Store the original availability array for edit modal
            availabilityRaw: staffMember.availability,
            status: staffMember.status,
            joinDate: new Date(staffMember.joinDate).toLocaleDateString(),
            avatar: avatar,
            branch: staffMember.branchName,
            branchId: staffMember.branchId,
            dateOfBirth: (staffMember.dateOfBirth || staffMember.dob) ? new Date(staffMember.dateOfBirth || staffMember.dob).toLocaleDateString() : null,
            gender: staffMember.gender || null
          };
        });

        console.log('Mapped staff data:', mappedStaff);
        setStaffMembers(mappedStaff);
        
        // Extract unique branches from staff data and notify parent
        const staffBranches: string[] = mappedStaff
          .map((staff: any) => staff.branch)
          .filter((branch: any): branch is string => 
            typeof branch === 'string' && branch.length > 0 && branch !== 'Unknown'
          );
        const uniqueStaffBranches = Array.from(new Set(staffBranches));
        console.log('Unique branches from staff data:', uniqueStaffBranches);
        onAccessibleBranchesChange?.(uniqueStaffBranches);
      } else if (response.statusCode !== 404) {
        // Only show error toast for non-404 responses
        console.error('Invalid staff API response:', response);
        setStaffMembers([]);
        onAccessibleBranchesChange?.([]);
        setToastMessage('Failed to load staff data. Please try again.');
        setToastType('error');
        setShowToast(true);
      } else {
        // For other 404 responses, just set empty array without toast
        console.log('No staff data returned. Setting empty array.');
        setStaffMembers([]);
        onAccessibleBranchesChange?.([]);
      }
    } catch (error: any) {
      // Check if this is a 403 error (access denied)
      const errorMessage = error.message || '';
      if (errorMessage.includes('403') || errorMessage.includes('HTTP error! status: 403')) {
        console.log('Access denied for staff data');
        setIsAccessDenied(true);
        setAccessDeniedMessage('Access denied to staff data');
        setIsLoadingStaff(false);
        onAccessDeniedChange?.(true);
        return;
      }
      
      // Check if this is a 404 "No trainers found" error that we want to handle silently
      if (errorMessage.includes('404') && errorMessage.includes('No trainers found')) {
        console.log('No staff found. Setting empty array.');
        setStaffMembers([]);
        onAccessibleBranchesChange?.([]);
      } else {
        console.error('Error fetching staff:', error);
        setStaffMembers([]);
        onAccessibleBranchesChange?.([]);
        setToastMessage('Failed to load staff data. Please check your connection.');
        setToastType('error');
        setShowToast(true);
      }
    } finally {
      setIsLoadingStaff(false);
    }
  };

  // Fetch trainers data function
  const loadTrainersData = async () => {
    console.log('Starting to fetch trainers data...');
    setIsLoadingTrainers(true);
    try {
      const response = await fetchTrainersDetails();
      console.log('Trainers API response:', response);

      if (response.statusCode === 403) {
        setIsAccessDenied(true);
        setAccessDeniedMessage(response.message || 'Access denied');
        setIsLoadingTrainers(false);
        onAccessDeniedChange?.(true);
        return;
      }

      // Log the first trainer object to verify memberCount field is present
      if (response.statusCode === 200 && Array.isArray(response.trainers) && response.trainers.length > 0) {
        console.log('First trainer data with memberCount:', response.trainers[0]);
      }

      // Check for a 404 "No trainers found" response, which we'll treat silently
      if (response.statusCode === 404 && response.message === "No trainers found") {
        console.log('No trainers found. Setting empty array.');
        setTrainersData([]);
        onAccessibleBranchesChange?.([]);
      } else if (response.statusCode === 200 && Array.isArray(response.trainers)) {
        // Map the API response to match our component structure
        const mappedTrainers = response.trainers.map((trainer: any) => {
          // Format availability for display
          let availabilityStr = 'Not Available';
          if (trainer.availability && Array.isArray(trainer.availability) && trainer.availability.length > 0) {
            // Function to convert full day names to 3-letter abbreviations
            const getDayAbbr = (dayName: string) => {
              const dayMap: { [key: string]: string } = {
                'MONDAY': 'Mon',
                'TUESDAY': 'Tue',
                'WEDNESDAY': 'Wed',
                'THURSDAY': 'Thu',
                'FRIDAY': 'Fri',
                'SATURDAY': 'Sat',
                'SUNDAY': 'Sun'
              };
              return dayMap[dayName.toUpperCase()] || dayName.substring(0, 3);
            };

            // Convert time format from 24-hour to 12-hour for display
            const formatTime = (time: string) => {
              const [hours] = time.split(':');
              const hour24 = parseInt(hours);
              const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
              const ampm = hour24 >= 12 ? 'PM' : 'AM';
              return `${hour12}${ampm}`;
            };

            const days = trainer.availability.map((avail: any) =>
              `${getDayAbbr(avail.dayOfWeek)}: ${formatTime(avail.startTime)}-${formatTime(avail.endTime)}`
            ).join(', ');
            availabilityStr = days;
          }

          // Generate avatar from name
          const nameParts = trainer.name.split(' ');
          const avatar = nameParts.length >= 2
            ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
            : trainer.name.substring(0, 2).toUpperCase();

          return {
            id: trainer.userId,
            name: trainer.name,
            email: trainer.email || '',
            phone: trainer.phoneNumber,
            specialty: trainer.specialty,
            experience: trainer.experience,
            certifications: trainer.certifications ? trainer.certifications.split(', ') : [],
            assignedMembers: trainer.memberCount || 0, // Use memberCount from API response or default to 0
            status: trainer.status,
            availability: availabilityStr,
            availabilityRaw: trainer.availability, // Store raw availability data for editing
            joinDate: trainer.joinDate,
            avatar: avatar,
            branch: trainer.branchName,
            gender: trainer.gender,
            dateOfBirth: trainer.dateOfBirth || trainer.dob,
            role: trainer.role,
            roleTitle: trainer.roleTitle
          };
        });

        setTrainersData(mappedTrainers);
        
        // Extract unique branches from trainers data
        const branches = response.trainers
          .map((trainer: any) => trainer.branchName)
          .filter((branch: string, index: number, array: string[]) => 
            branch && array.indexOf(branch) === index
          );
        
        console.log('Extracted trainer branches:', branches);
        onAccessibleBranchesChange?.(branches);
      } else if (response.statusCode !== 404) {
        // Only show error toast for non-404 responses
        console.error('Invalid trainers API response format:', response);
        setToastMessage('Failed to load trainers data. Invalid response format.');
        setToastType('error');
        setShowToast(true);
        onAccessibleBranchesChange?.([]);
      }
    } catch (error: any) {
      // Check if this is a 403 error (access denied)
      const errorMessage = error.message || '';
      if (errorMessage.includes('403') || errorMessage.includes('HTTP error! status: 403')) {
        console.log('Access denied for trainers data');
        setIsAccessDenied(true);
        setAccessDeniedMessage('Access denied to trainers data');
        setIsLoadingTrainers(false);
        onAccessDeniedChange?.(true);
        return;
      }
      
      // Check if this is a 404 "No trainers found" error that we want to handle silently
      if (errorMessage.includes('404') && errorMessage.includes('No trainers found')) {
        console.log('No trainers found. Setting empty array.');
        setTrainersData([]);
        onAccessibleBranchesChange?.([]);
      } else {
        console.error('Error fetching trainers data:', error);
        setToastMessage('Failed to load trainers data. Please check your connection.');
        setToastType('error');
        setShowToast(true);
        onAccessibleBranchesChange?.([]);
      }
    } finally {
      setIsLoadingTrainers(false);
    }
  };

  // Pre-fetch both trainers and staff data when component mounts for seamless tab switching
  useEffect(() => {
    const preloadAllData = async () => {
      console.log('Pre-loading all data for seamless tab switching...');
      setIsPreloadingData(true);

      // Start both data fetches in parallel
      const trainersPromise = loadTrainersData();
      const staffPromise = loadStaffData(); // Load all staff initially

      try {
        await Promise.all([trainersPromise, staffPromise]);
        console.log('All data pre-loaded successfully');
        setDataPreloaded(true);
      } catch (error) {
        console.error('Error pre-loading data:', error);
      } finally {
        setIsPreloadingData(false);
      }
    };

    preloadAllData();
  }, []); // Only run on component mount

  // Update both trainers and staff data when branch selection changes
  useEffect(() => {
    if (dataPreloaded && branches.length > 0) {
      // Determine branch ID if a specific branch is selected
      let branchId: number | undefined = undefined;
      if (selectedBranch !== 'All Branches') {
        const selectedBranchObj = branches.find(branch => branch.name === selectedBranch);
        if (selectedBranchObj) {
          branchId = selectedBranchObj.id;
        }
      }
      
      // Reload both trainers and staff data for accurate counts
      console.log('Branch changed to:', selectedBranch, 'Reloading data...');
      loadTrainersData(); // Trainers data doesn't use branch filtering in API, so load all
      loadStaffData(branchId); // Staff data uses branch filtering
    }
  }, [selectedBranch, branches, dataPreloaded]);

  // Subscribe to branch refresh notifications
  useEffect(() => {
    const unsubscribe = subscribeToBranchRefresh(() => {
      console.log('Branch refresh notification received in Trainers component');
      // Reload branches when notification is received
      const reloadBranches = async () => {
        console.log('Refreshing branches due to notification...');
        setIsLoadingBranches(true);
        try {
          const response = await fetchBranches();
          if (response.statusCode === 404 && response.message && response.message.toLowerCase().includes('no branches found')) {
            setBranches([]);
          } else if (response.statusCode === 200 && Array.isArray(response.branches)) {
            const activeBranches = response.branches.filter((branch: { id: number, name: string, isActive?: boolean }) => branch.isActive === true);
            const formattedBranches = activeBranches.map((branch: { id: number, name: string, isActive?: boolean }) => ({
              id: branch.id,
              name: branch.name,
              status: 'active'
            }));
            setBranches(formattedBranches);
            console.log('Branches refreshed successfully:', formattedBranches);
          }
        } catch (error) {
          console.error('Error refreshing branches:', error);
        } finally {
          setIsLoadingBranches(false);
        }
      };

      reloadBranches();
    });

    // Cleanup subscription on component unmount
    return unsubscribe;
  }, []);

  // Auto-select branch for new staff when only one branch is available
  useEffect(() => {
    if (branches.length === 1 && !isLoadingBranches) {
      setNewStaff(prev => ({
        ...prev,
        branch: branches[0].id.toString()
      }));
    }
  }, [branches, isLoadingBranches]);

  // Auto-select branch for new trainer when only one branch is available
  useEffect(() => {
    if (branches.length === 1 && !isLoadingBranches) {
      setNewTrainer(prev => ({
        ...prev,
        branch: branches[0].name
      }));
    }
  }, [branches, isLoadingBranches]);

  const handleStaffInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    // Phone number validation: only allow digits and limit to 10 digits
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '');
      if (digitsOnly.length <= 10) {
        setNewStaff({
          ...newStaff,
          [name]: digitsOnly
        });
      }
      return;
    }

    setNewStaff({
      ...newStaff,
      [name]: value
    });
  };

  type AvailabilityDay = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  type AvailabilityField = 'selected' | 'startTime' | 'endTime';
  type AvailabilityObject = {
    [key in AvailabilityDay]: {
      selected: boolean;
      startTime: string;
      endTime: string;
    }
  };

  // Convert string availability to object format
  const parseAvailability = (availabilityString: string): AvailabilityObject => {
    const defaultAvailability: AvailabilityObject = {
      monday: { selected: false, startTime: '09:00', endTime: '17:00' },
      tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
      friday: { selected: false, startTime: '09:00', endTime: '17:00' },
      saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
      sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
    };

    if (!availabilityString) return defaultAvailability;

    const dayMap: Record<string, AvailabilityDay> = {
      'Mon': 'monday',
      'Tue': 'tuesday',
      'Wed': 'wednesday',
      'Thu': 'thursday',
      'Fri': 'friday',
      'Sat': 'saturday',
      'Sun': 'sunday'
    };

    // Process entries like "Mon-Fri: 9AM-5PM", "Sat-Sun: 10AM-4PM"
    const entries = availabilityString.split(', ');
    entries.forEach(entry => {
      const [daysPart, timePart] = entry.split(': ');
      if (!daysPart || !timePart) return;

      let days: AvailabilityDay[] = [];

      // Handle ranges like "Mon-Fri" or single days
      if (daysPart.includes('-')) {
        const [startDay, endDay] = daysPart.split('-');
        const startIndex = Object.keys(dayMap).indexOf(startDay);
        const endIndex = Object.keys(dayMap).indexOf(endDay);

        if (startIndex >= 0 && endIndex >= 0) {
          const dayKeys = Object.keys(dayMap);
          for (let i = startIndex; i <= endIndex; i++) {
            const day = dayMap[dayKeys[i]];
            if (day) days.push(day);
          }
        }
      } else {
        const day = dayMap[daysPart];
        if (day) days.push(day);
      }

      // Parse time range like "9AM-5PM"
      let startTime = '09:00';
      let endTime = '17:00';

      if (timePart.includes('-')) {
        const [startPart, endPart] = timePart.split('-');

        // Convert 12h to 24h format
        const convertTime = (timeStr: string): string => {
          let hour = parseInt(timeStr.replace(/[^0-9]/g, ''));
          const isPM = timeStr.toUpperCase().includes('PM');

          if (isPM && hour !== 12) hour += 12;
          if (!isPM && hour === 12) hour = 0;

          return `${hour.toString().padStart(2, '0')}:00`;
        };

        startTime = convertTime(startPart);
        endTime = convertTime(endPart);
      }

      // Update days in result
      days.forEach(day => {
        defaultAvailability[day] = {
          selected: true,
          startTime,
          endTime
        };
      });
    });

    return defaultAvailability;
  };

  // Format object availability to string
  const formatAvailability = (availabilityObj: AvailabilityObject): string => {
    return Object.entries(availabilityObj)
      .filter(([_, value]) => value.selected)
      .map(([day, value]) => {
        const dayName = day.charAt(0).toUpperCase() + day.slice(1, 3);
        return `${dayName}: ${value.startTime}-${value.endTime}`;
      })
      .join(', ');
  };

  const handleAvailabilityChange = (day: string, field: AvailabilityField, value: boolean | string) => {
    setNewStaff({
      ...newStaff,
      availability: {
        ...newStaff.availability,
        [day]: {
          ...newStaff.availability[day as keyof typeof newStaff.availability],
          [field]: value
        }
      }
    });
  };

  const handleAddStaff = async () => {
    try {
      setIsSavingStaff(true);

      // Validate required fields only
      if (!newStaff.name.trim()) {
        setToastMessage('Full name is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.phone.trim()) {
        setToastMessage('Phone number is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Validate phone number is exactly 10 digits
      if (newStaff.phone.length !== 10) {
        setToastMessage('Phone number must be exactly 10 digits');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.gender) {
        setToastMessage('Gender is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.role) {
        setToastMessage('Role is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newStaff.branch) {
        setToastMessage('Please select a branch');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Convert branch ID to number (since it comes from dropdown as string)
      const branchId = parseInt(newStaff.branch);
      if (isNaN(branchId)) {
        setToastMessage('Invalid branch selected');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Format availability array for API
      const availabilityArray = Object.entries(newStaff.availability)
        .filter(([_, value]) => value.selected)
        .map(([day, value]) => ({
          dayOfWeek: day.charAt(0).toUpperCase() + day.slice(1),
          startTime: value.startTime,
          endTime: value.endTime
        }));

      // Prepare API data
      const staffData = {
        user: {
          fullName: newStaff.name,
          phoneNumber: newStaff.phone,
          gender: newStaff.gender,
          role: "Staff",
          branchId: branchId,
          ...(newStaff.email && newStaff.email.trim() !== '' && { email: newStaff.email }),
          ...(newStaff.dob && newStaff.dob.trim() !== '' && { dob: newStaff.dob })
        },
        staffDetails: {
          roleTitle: newStaff.role
        },
        ...(availabilityArray.length > 0 && { availability: availabilityArray })
      };

      console.log('Staff data being sent to API:', staffData);

      const response = await registerStaff(staffData);

      if (response && response.statusCode === 201) {
        setToastMessage(response.message || 'Staff registered successfully');
        setToastType('success');
        setShowToast(true);

        // Close modal and reset form
        setShowAddStaffModal(false);
        // Switch to staff tab when a new staff member is added
        setActiveTab('staff');
        setNewStaff({
          name: '',
          email: '',
          phone: '',
          role: 'Receptionist',
          dob: '',
          gender: 'Male',
          availability: {
            monday: { selected: false, startTime: '09:00', endTime: '17:00' },
            tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
            wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
            thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
            friday: { selected: false, startTime: '09:00', endTime: '17:00' },
            saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
            sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
          },
          branch: ''
        });

        // Create new staff record locally and append to existing data
        const newStaffRecord = {
          id: response.userId || Date.now(), // Use returned ID or timestamp as fallback
          name: newStaff.name,
          email: newStaff.email || '',
          phone: newStaff.phone,
          role: newStaff.role,
          availability: availabilityArray.length > 0
            ? availabilityArray.map((avail: any) => {
              const getDayAbbr = (dayName: string) => {
                const dayMap: { [key: string]: string } = {
                  'MONDAY': 'Mon',
                  'TUESDAY': 'Tue',
                  'WEDNESDAY': 'Wed',
                  'THURSDAY': 'Thu',
                  'FRIDAY': 'Fri',
                  'SATURDAY': 'Sat',
                  'SUNDAY': 'Sun'
                };
                return dayMap[dayName.toUpperCase()] || dayName.substring(0, 3);
              };
              return `${getDayAbbr(avail.dayOfWeek)}: ${avail.startTime}-${avail.endTime}`;
            }).join(', ')
            : 'Not Set',
          status: 'Active', // Default status for new staff
          joinDate: new Date().toLocaleDateString(),
          avatar: (() => {
            const nameParts = newStaff.name.split(' ');
            return nameParts.length >= 2
              ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
              : newStaff.name.substring(0, 2).toUpperCase();
          })(),
          branch: newStaff.branch,
          branchId: branchId,
          dateOfBirth: newStaff.dob ? new Date(newStaff.dob).toLocaleDateString() : null,
          gender: newStaff.gender
        };

        // Add the new staff record to the existing staff list
        setStaffMembers(prevStaff => [...prevStaff, newStaffRecord]);
      } else {
        // Display the exact error message from the API
        setToastMessage(response?.message || 'Failed to register staff. Please try again.');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error) {
      console.error('Error registering staff:', error);
      setToastMessage(error instanceof Error ? error.message : 'Failed to register staff. Please try again.');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingStaff(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-800';
      case 'On Leave':
      case 'OnLeave': return 'bg-yellow-100 text-yellow-800';
      case 'Inactive': return 'bg-red-100 text-red-800';
      default: return 'bg-[#D5A64A] bg-opacity-20 text-gray-300';
    }
  };

  const filteredTrainers = trainersData.filter(trainer => {
    const matchesSearch = trainer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trainer.specialty.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (trainer.email && trainer.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesSpecialty = selectedSpecialty === 'All Specialties' || trainer.specialty === selectedSpecialty;
    const matchesStatus = selectedStatus === 'All Status' || trainer.status === selectedStatus;
    // Use navbar branch selection if available, otherwise use local selectedBranch
    const effectiveBranch = selectedBranch !== 'All Branches' ? selectedBranch : selectedBranchState;
    const matchesBranch = effectiveBranch === 'All Branches' || trainer.branch === effectiveBranch;

    // Experience range filter
    const matchesExperience = selectedExperienceRange === 'All Experience' || (() => {
      const years = parseInt(trainer.experience);
      if (selectedExperienceRange === '0-2 years') {
        return years >= 0 && years <= 2;
      } else if (selectedExperienceRange === '3-5 years') {
        return years >= 3 && years <= 5;
      } else if (selectedExperienceRange === '6+ years') {
        return years >= 6;
      }
      return true;
    })();

    // Availability days filter
    const matchesAvailability = selectedAvailabilityDays === 'All Days' || (() => {
      if (selectedAvailabilityDays === 'Mon-Fri' && trainer.availability.toLowerCase().includes('mon') && trainer.availability.toLowerCase().includes('fri')) {
        return true;
      } else if (selectedAvailabilityDays === 'Sat-Sun' && (trainer.availability.toLowerCase().includes('sat') || trainer.availability.toLowerCase().includes('sun'))) {
        return true;
      } else if (selectedAvailabilityDays === 'Weekends Only' && trainer.availability.toLowerCase().includes('sat') && trainer.availability.toLowerCase().includes('sun') &&
        !trainer.availability.toLowerCase().includes('mon') && !trainer.availability.toLowerCase().includes('tue') &&
        !trainer.availability.toLowerCase().includes('wed') && !trainer.availability.toLowerCase().includes('thu') &&
        !trainer.availability.toLowerCase().includes('fri')) {
        return true;
      }
      return false;
    })();

    return matchesSearch && matchesSpecialty && matchesStatus && matchesBranch && matchesExperience && matchesAvailability;
  });

  const filteredStaff = staffMembers.filter(staffMember => {
    const matchesSearch = staffMember.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      staffMember.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (staffMember.email && staffMember.email.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesRole = selectedRole === 'All Roles' || staffMember.role === selectedRole;
    const matchesStatus = selectedStatus === 'All Status' || staffMember.status === selectedStatus;
    // Use navbar branch selection if available, otherwise use local selectedBranch
    const effectiveBranch = selectedBranch !== 'All Branches' ? selectedBranch : selectedBranchState;
    const matchesBranch = effectiveBranch === 'All Branches' || staffMember.branch === effectiveBranch;

    // Availability days filter - also apply to staff
    const matchesAvailability = selectedAvailabilityDays === 'All Days' || (() => {
      if (selectedAvailabilityDays === 'Mon-Fri' && staffMember.availability.toLowerCase().includes('mon') && staffMember.availability.toLowerCase().includes('fri')) {
        return true;
      } else if (selectedAvailabilityDays === 'Sat-Sun' && (staffMember.availability.toLowerCase().includes('sat') || staffMember.availability.toLowerCase().includes('sun'))) {
        return true;
      } else if (selectedAvailabilityDays === 'Weekends Only' && staffMember.availability.toLowerCase().includes('sat') && staffMember.availability.toLowerCase().includes('sun') &&
        !staffMember.availability.toLowerCase().includes('mon') && !staffMember.availability.toLowerCase().includes('tue') &&
        !staffMember.availability.toLowerCase().includes('wed') && !staffMember.availability.toLowerCase().includes('thu') &&
        !staffMember.availability.toLowerCase().includes('fri')) {
        return true;
      }
      return false;
    })();

    return matchesSearch && matchesRole && matchesStatus && matchesBranch && matchesAvailability;
  });

  const openTrainerModal = (trainer: any) => {
    // Set the selected trainer with existing data, including memberCount from API
    setSelectedTrainer(trainer);
    setShowModal(true);

    // No need to fetch assigned members count separately as we now have memberCount from the API
    console.log('Opening trainer modal with assigned members:', trainer.assignedMembers);
  };

  const openEditModal = (trainer: any) => {
    // Convert raw API availability data to UI format if available
    let availabilityObj;
    if (trainer.availabilityRaw && Array.isArray(trainer.availabilityRaw)) {
      // Convert API format to UI format
      availabilityObj = convertApiAvailabilityToUI(trainer.availabilityRaw);
    } else {
      // Fallback to parsing the availability string
      availabilityObj = parseAvailability(trainer.availability);
    }

    console.log('Available branches in openEditModal:', branches);

    // Find branch ID from branch name if it exists but branch ID doesn't
    let branchId = trainer.branchId;
    if (!branchId && trainer.branch && branches.length > 0) {
      const foundBranch = branches.find(b => b.name === trainer.branch);
      if (foundBranch) {
        branchId = foundBranch.id;
      }
    }

    console.log('Setting trainer with branchId:', branchId);

    setEditTrainer({ ...trainer, availabilityObj, branchId });
    setShowEditModal(true);
  };

  // Convert API availability format to UI format
  const convertApiAvailabilityToUI = (apiAvailability: Array<{ dayOfWeek: string, startTime: string, endTime: string }>): AvailabilityObject => {
    const defaultAvailability: AvailabilityObject = {
      monday: { selected: false, startTime: '09:00', endTime: '17:00' },
      tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
      thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
      friday: { selected: false, startTime: '09:00', endTime: '17:00' },
      saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
      sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
    };

    const dayMapping: Record<string, AvailabilityDay> = {
      'MONDAY': 'monday',
      'TUESDAY': 'tuesday',
      'WEDNESDAY': 'wednesday',
      'THURSDAY': 'thursday',
      'FRIDAY': 'friday',
      'SATURDAY': 'saturday',
      'SUNDAY': 'sunday'
    };

    // Set availability for each day from API data
    for (const avail of apiAvailability) {
      const dayKey = dayMapping[avail.dayOfWeek.toUpperCase()];
      if (dayKey) {
        defaultAvailability[dayKey] = {
          selected: true,
          startTime: avail.startTime,
          endTime: avail.endTime
        };
      }
    }

    return defaultAvailability;
  };

  const openStaffModal = (staff: any) => {
    setSelectedStaff(staff);
    setShowStaffModal(true);
  };

  // Helper function to ensure dates are in ISO format (YYYY-MM-DD)
  const formatDateToISO = (dateString: string | null): string => {
    if (!dateString) return '';

    try {
      // Try to create a Date object from the string
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return ''; // Invalid date

      // Format as ISO date string (YYYY-MM-DD)
      return date.toISOString().split('T')[0];
    } catch (error) {
      console.error('Error formatting date:', error);
      return '';
    }
  };

  // We're using the existing convertApiAvailabilityToUI function defined later in the file

  const openEditStaffModal = (staff: any) => {
    console.log('Opening edit staff modal with data:', staff);

    // Get availability in correct format for UI
    let availabilityObj;

    // First check if we have the raw availability array stored
    if (Array.isArray(staff.availabilityRaw)) {
      console.log('Staff has raw availability array:', staff.availabilityRaw);
      // Make sure this is a deep clone since we will modify it
      availabilityObj = JSON.parse(JSON.stringify(convertApiAvailabilityToUI(staff.availabilityRaw)));
      console.log('Converted raw availability to object:', availabilityObj);
    }
    // Then check if availability itself is an array (direct from API)
    else if (Array.isArray(staff.availability)) {
      console.log('Staff has availability array from API:', staff.availability);
      availabilityObj = JSON.parse(JSON.stringify(convertApiAvailabilityToUI(staff.availability)));
      console.log('Converted availability object:', availabilityObj);
    }
    // Fall back to parsing string
    else {
      console.log('Staff has availability string, parsing:', staff.availability);
      availabilityObj = parseAvailability(staff.availability);
    }

    // Normalize status value to handle case insensitivity
    let normalizedStatus = 'Active'; // Default status
    if (staff.status) {
      const status = staff.status.toLowerCase();
      if (status === 'active') normalizedStatus = 'Active';
      else if (status === 'inactive') normalizedStatus = 'Inactive';
      else if (status === 'on leave' || status === 'onleave' || status === 'on-leave') normalizedStatus = 'OnLeave';
    }

    // Handle date of birth conversion - the staff data has dateOfBirth in localized format
    let dob = '';
    if (staff.dateOfBirth || staff.dob) {
      try {
        // Convert the localized date string back to ISO format for the input
        const dateValue = staff.dateOfBirth || staff.dob;
        const date = new Date(dateValue);
        if (!isNaN(date.getTime())) {
          dob = date.toISOString().split('T')[0];
        }
      } catch (error) {
        console.error('Error parsing date of birth:', error);
        dob = '';
      }
    }

    // Ensure join date is in ISO format (YYYY-MM-DD)
    const joinDate = formatDateToISO(staff.joinDate);

    // If branchId is not available but branch name is, find the branchId
    let branchId = staff.branchId;
    if (!branchId && staff.branch) {
      const foundBranch = branches.find(b => b.name === staff.branch);
      branchId = foundBranch ? foundBranch.id : null;
    }

    const editStaffData = {
      ...staff,
      availabilityObj,
      status: normalizedStatus,
      dob,
      joinDate,
      branchId
    };

    console.log('Setting editStaff data with availabilityObj:', editStaffData);
    setEditStaff(editStaffData);

    setShowEditStaffModal(true);
  };

  const handleEditTrainer = async () => {
    if (!editTrainer) return;

    setIsSavingTrainerEdit(true);
    try {
      console.log('Editing trainer with data:', editTrainer);

      // Prepare the update data according to the API specification
      const updateData: any = {};

      // Only include fields that are provided
      if (editTrainer.name) updateData.fullName = editTrainer.name;
      // Only include email if it exists and isn't empty
      if (editTrainer.email && editTrainer.email.trim() !== '') updateData.email = editTrainer.email;
      if (editTrainer.phone) updateData.phone = editTrainer.phone;
      if (editTrainer.specialty) updateData.specialty = editTrainer.specialty;
      if (editTrainer.experience) updateData.experience = editTrainer.experience;
      if (editTrainer.status) updateData.status = editTrainer.status;
      // Include branch ID if provided
      if (editTrainer.branchId) {
        updateData.branchId = editTrainer.branchId;
        console.log('Including branchId in update data:', editTrainer.branchId);
      } else {
        console.warn('No branchId found in editTrainer object');
      }

      // Handle certifications (convert from array to string if needed)
      if (editTrainer.certifications && Array.isArray(editTrainer.certifications)) {
        updateData.certifications = editTrainer.certifications.join(', ');
      } else if (editTrainer.certifications) {
        updateData.certifications = editTrainer.certifications;
      }

      // Handle availability (convert from internal format to API format)
      if (editTrainer.availabilityRaw && Array.isArray(editTrainer.availabilityRaw)) {
        updateData.availability = editTrainer.availabilityRaw.map((avail: any) => ({
          dayOfWeek: avail.dayOfWeek,
          startTime: avail.startTime,
          endTime: avail.endTime
        }));
      }

      console.log('Updating trainer with ID:', editTrainer.id);
      console.log('Update data:', updateData);

      // Call the API
      const response = await updateTrainer(editTrainer.id, updateData);

      if (response && response.statusCode === 200) {
        // Show success toast with API message
        setToastMessage(response.message || 'Trainer details updated successfully!');
        setToastType('success');
        setShowToast(true);

        // Close the modal
        setShowEditModal(false);
        setEditTrainer(null);

        // Refresh the trainers list
        await loadTrainersData();
      } else {
        // Show error message from API
        setToastMessage(response?.message || 'Failed to update trainer');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error) {
      console.error('Error updating trainer:', error);
      setToastMessage(error instanceof Error ? error.message : 'Failed to update trainer. Please try again.');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingTrainerEdit(false);
    }
  };

  // Helper function to format dates to YYYY-MM-DD for the API
  const formatDateForAPI = (dateString: string): string => {
    if (!dateString) return "";

    // Check if the date is already in YYYY-MM-DD format
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
      return dateString;
    }

    try {
      // Try to create a Date object and format it
      const date = new Date(dateString);

      // Check if the date is valid
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      }

      // Try to parse MM/DD/YYYY format manually
      const parts = dateString.split('/');
      if (parts.length === 3) {
        const month = parts[0].padStart(2, '0');
        const day = parts[1].padStart(2, '0');
        const year = parts[2];
        return `${year}-${month}-${day}`;
      }
    } catch (error) {
      console.error("Error parsing date:", error);
    }

    // If all else fails, return empty string to avoid errors
    return "";
  };

  const handleEditStaff = async () => {
    if (!editStaff) return;

    // Validate required fields
    if (!editStaff.branchId) {
      setToastMessage('Please select a branch');
      setToastType('error');
      setShowToast(true);
      return;
    }

    setIsSavingStaffEdit(true);
    try {
      // Prepare the update data according to the API specification
      const updateData: any = {};

      // Always include these fields in the request
      updateData.fullName = editStaff.name || "";

      // Ensure branchId is included
      updateData.branchId = editStaff.branchId;
      console.log('Including branchId in staff update:', editStaff.branchId);

      updateData.roleTitle = editStaff.role || "Receptionist"; // Use role instead of roleTitle from form

      // Include email field regardless of whether it's empty or not
      updateData.email = editStaff.email || "";

      updateData.gender = editStaff.gender || "Male";

      // Format dates properly for the API
      updateData.dob = formatDateForAPI(editStaff.dob || "");
      updateData.phone = editStaff.phone || "";
      updateData.joinDate = formatDateForAPI(editStaff.joinDate || "");

      // Normalize status to required format with no spaces (OnLeave instead of On Leave)
      if (editStaff.status) {
        const status = editStaff.status.toLowerCase();
        if (status === 'active') updateData.status = 'Active';
        else if (status === 'inactive') updateData.status = 'Inactive';
        else if (status === 'on leave' || status === 'onleave' || status === 'on-leave') updateData.status = 'OnLeave';
        else updateData.status = editStaff.status;
      } else {
        updateData.status = 'Active'; // Default status
      }

      // Process availability data to match the required format
      if (editStaff.availabilityObj) {
        console.log('Processing availability from availabilityObj:', editStaff.availabilityObj);

        const availability = Object.entries(editStaff.availabilityObj)
          .filter(([_, value]: [string, any]) => value.selected)
          .map(([day, value]: [string, any]) => {
            // Map day values properly (e.g., "monday" -> "MONDAY")
            const dayUpper = day.toUpperCase();

            return {
              dayOfWeek: dayUpper,
              startTime: value.startTime,
              endTime: value.endTime
            };
          });

        console.log('Processed availability for API:', availability);

        // Only include availability if there are selected days
        if (availability.length > 0) {
          updateData.availability = availability;
        }
      }
      // Log the data we're sending to help debug
      console.log('Data being sent to API:', updateData);

      const response = await updateStaff(editStaff.id, updateData);
      if (response && response.statusCode === 200) {
        // Show success message from API
        setToastMessage(response.message || 'Staff updated successfully!');
        setToastType('success');
        setShowToast(true);
        setShowEditStaffModal(false);
        setEditStaff(null);
        await loadStaffData(); // Correctly loading staff data after update
      } else {
        // Show error message from API
        setToastMessage(response?.message || 'Failed to update staff');
        setToastType('error');
        setShowToast(true);
      }
    } catch (error) {
      console.error('Error updating staff:', error);
      setToastMessage(error instanceof Error ? error.message : 'Failed to update staff. Please try again.');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingStaffEdit(false);
    }
  };

  // Function to update status via toggle button
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    // Phone number validation: only allow digits and limit to 10 digits
    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '');
      if (digitsOnly.length <= 10) {
        setNewTrainer({
          ...newTrainer,
          [name]: digitsOnly
        });
      }
      return;
    }

    // Experience field validation: only allow numbers
    if (name === 'experience') {
      const numbersOnly = value.replace(/\D/g, '');
      setNewTrainer({
        ...newTrainer,
        [name]: numbersOnly
      });
      return;
    }

    setNewTrainer({
      ...newTrainer,
      [name]: value
    });
  };

  const handleTrainerAvailabilityChange = (day: string, field: 'selected' | 'startTime' | 'endTime', value: boolean | string) => {
    setNewTrainer({
      ...newTrainer,
      availability: {
        ...newTrainer.availability,
        [day]: {
          ...newTrainer.availability[day as keyof typeof newTrainer.availability],
          [field]: value
        }
      }
    });
  };

  const handleAddTrainer = async () => {
    try {
      setIsSavingTrainer(true);

      // Validate required fields only
      if (!newTrainer.name.trim()) {
        setToastMessage('Full name is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newTrainer.phone.trim()) {
        setToastMessage('Phone number is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Validate phone number is exactly 10 digits
      if (newTrainer.phone.length !== 10) {
        setToastMessage('Phone number must be exactly 10 digits');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newTrainer.gender) {
        setToastMessage('Gender is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newTrainer.branch) {
        setToastMessage('Branch is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      if (!newTrainer.specialty) {
        setToastMessage('Specialty is required');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Get selected branch ID from our branches array
      const branchId = getBranchIdByName(newTrainer.branch, branches);

      // If no branch is selected or branch ID cannot be found, show error
      if (!branchId) {
        setToastMessage('Please select a valid branch');
        setToastType('error');
        setShowToast(true);
        return;
      }

      // Format availability for API (optional - only include selected days)
      const availability = Object.entries(newTrainer.availability)
        .filter(([_, value]) => value.selected)
        .map(([day, value]) => {
          // Capitalize first letter of the day
          const dayOfWeek = day.charAt(0).toUpperCase() + day.slice(1);
          return {
            dayOfWeek,
            startTime: value.startTime,
            endTime: value.endTime
          };
        });

      // Parse certifications from comma-separated string to array (optional)
      const certifications = newTrainer.certifications && typeof newTrainer.certifications === 'string' && newTrainer.certifications.trim()
        ? newTrainer.certifications.split(',').map((cert: string) => cert.trim())
        : [];

      // Parse experience years (optional, default to 0)
      const experienceYears = newTrainer.experience && newTrainer.experience.trim()
        ? parseInt(newTrainer.experience.replace(/\D/g, '')) || 0
        : 0;

      // Format trainer data according to API requirements
      const formattedTrainerData = {
        user: {
          fullName: newTrainer.name.trim(),
          ...(newTrainer.email && newTrainer.email.trim() && { email: newTrainer.email.trim() }), // Only include if provided
          phoneNumber: newTrainer.phone.trim(),
          ...(newTrainer.dob && { dob: newTrainer.dob }), // Only include if provided
          gender: newTrainer.gender,
          role: "Trainer", // Hard-coded as we're adding a trainer
          branchId: branchId
        },
        trainerDetails: {
          specialization: newTrainer.specialty,
          experienceYears: experienceYears,
          ...(certifications.length > 0 && { certifications: certifications }) // Only include if provided
        },
        ...(availability.length > 0 && { availability: availability }) // Only include if provided
      };

      console.log('Formatted trainer data for API:', formattedTrainerData);

      // Call the API
      const response = await registerTrainer(formattedTrainerData);

      if (response.statusCode === 201) {
        // Display the exact message from API response
        setToastMessage(response.message || 'Trainer registered successfully');
        setToastType('success');
        setShowToast(true);
        setShowAddModal(false);
        // Switch to trainers tab when a new trainer is added
        setActiveTab('trainers');

        // Create new trainer record locally and append to existing data
        const newTrainerRecord = {
          id: response.userId || Date.now(), // Use returned ID or timestamp as fallback
          name: newTrainer.name,
          email: newTrainer.email || '',
          phone: newTrainer.phone,
          specialty: newTrainer.specialty,
          experience: experienceYears.toString(),
          certifications: certifications,
          assignedMembers: 0, // Default for new trainers
          status: 'Active', // Default status for new trainers
          availability: availability.length > 0
            ? availability.map((avail: any) => {
              const formatTime = (time: string) => {
                const [hours] = time.split(':');
                const hour24 = parseInt(hours);
                const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
                const ampm = hour24 >= 12 ? 'PM' : 'AM';
                return `${hour12}${ampm}`;
              };
              const getDayAbbr = (dayName: string) => {
                const dayMap: { [key: string]: string } = {
                  'Monday': 'Mon', 'Tuesday': 'Tue', 'Wednesday': 'Wed',
                  'Thursday': 'Thu', 'Friday': 'Fri', 'Saturday': 'Sat', 'Sunday': 'Sun'
                };
                return dayMap[dayName] || dayName.substring(0, 3);
              };
              return `${getDayAbbr(avail.dayOfWeek)}: ${formatTime(avail.startTime)}-${formatTime(avail.endTime)}`;
            }).join(', ')
            : 'Not Set',
          availabilityRaw: availability, // Store raw availability data for editing
          joinDate: new Date().toISOString(),
          avatar: (() => {
            const nameParts = newTrainer.name.split(' ');
            return nameParts.length >= 2
              ? `${nameParts[0][0]}${nameParts[1][0]}`.toUpperCase()
              : newTrainer.name.substring(0, 2).toUpperCase();
          })(),
          branch: newTrainer.branch,
          gender: newTrainer.gender,
          dateOfBirth: newTrainer.dob || null,
          role: 'Trainer',
          roleTitle: 'Trainer'
        };

        // Add the new trainer record to the existing trainers list
        setTrainersData(prevTrainers => [...prevTrainers, newTrainerRecord]);

        // Reset the form after successful addition
        setNewTrainer({
          name: '',
          email: '',
          phone: '',
          specialty: 'Strength Training',
          experience: '',
          dob: '',
          gender: 'Male',
          certifications: [],
          availability: {
            monday: { selected: false, startTime: '09:00', endTime: '17:00' },
            tuesday: { selected: false, startTime: '09:00', endTime: '17:00' },
            wednesday: { selected: false, startTime: '09:00', endTime: '17:00' },
            thursday: { selected: false, startTime: '09:00', endTime: '17:00' },
            friday: { selected: false, startTime: '09:00', endTime: '17:00' },
            saturday: { selected: false, startTime: '09:00', endTime: '17:00' },
            sunday: { selected: false, startTime: '09:00', endTime: '17:00' }
          },
          branch: branches.length > 0 ? branches[0].name : ''
        });
      } else {
        throw new Error(response.message || 'Failed to register trainer');
      }
    } catch (error: any) {
      console.error('Error registering trainer:', error);
      setToastMessage(error.message || 'Failed to register trainer');
      setToastType('error');
      setShowToast(true);
    } finally {
      setIsSavingTrainer(false);
    }
  };

  // Calculate totals for cards (filtered by selected branch)
  const getBranchFilteredTrainers = () => {
    if (selectedBranch === 'All Branches') return trainersData;
    return trainersData.filter(trainer => trainer.branch === selectedBranch);
  };

  const getBranchFilteredStaff = () => {
    if (selectedBranch === 'All Branches') return staffMembers;
    return staffMembers.filter(staff => staff.branch === selectedBranch);
  };

  const branchFilteredTrainers = getBranchFilteredTrainers();
  const branchFilteredStaff = getBranchFilteredStaff();

  const totalTrainers = branchFilteredTrainers.length;
  const totalAdmins = branchFilteredStaff.filter(s => s.role === 'Admin').length;
  const totalManagers = branchFilteredStaff.filter(s => s.role === 'Manager').length;
  const totalReceptionists = branchFilteredStaff.filter(s => s.role === 'Receptionist').length;

  return (
    <div className="body-garage-team space-y-6">

      <style>{`
        .body-garage-team {
          --bg: #100E0B; --surface: #171411; --surface-raised: #302820;
          --accent: #D5A64A; --accent-bright: #FFC400;
          color: #F5F0E7; isolation: isolate;
        }
        .body-garage-team > * { animation: bg-rise .3s ease both; }
        .body-garage-team button, .body-garage-team input, .body-garage-team select { transition: all .18s ease; }
        .body-garage-team input, .body-garage-team select, .body-garage-team textarea {
          color: #F5F0E7 !important; color-scheme: dark; background: #302820 !important;
          border: 1px solid #263D5B !important; border-radius: 8px !important;
        }
        .body-garage-team input:focus, .body-garage-team select:focus, .body-garage-team textarea:focus {
          outline: none; border-color: #D5A64A !important; box-shadow: 0 0 0 3px rgba(213,166,74,.18) !important;
        }
        .body-garage-team input::placeholder, .body-garage-team textarea::placeholder { color: #94A3B8 !important; }
        .body-garage-team option { background: #302820; color: #F5F0E7; }
        .body-garage-team [class*="bg-[#151515]"], .body-garage-team [class*="bg-[#171411]"],
        .body-garage-team [class*="bg-[#211C16]"] { box-shadow: 0 8px 24px rgba(0,0,0,.16); }
        .body-garage-team [class*="rounded-xl"][class*="border"] {
          border-color: #302820 !important; transition: border-color .2s, box-shadow .2s, transform .2s;
        }
        .body-garage-team [class*="rounded-xl"][class*="border"]:hover {
          border-color: rgba(213,166,74,.55) !important; box-shadow: 0 12px 28px rgba(0,0,0,.24);
        }
        .body-garage-team button[class*="bg-[#D5A64A]"] {
          background: linear-gradient(135deg,#FFD43B,#D5A64A) !important; color: white !important;
          border: 1px solid rgba(213,166,74,.3) !important; box-shadow: 0 5px 14px rgba(213,166,74,.2);
          font-weight: 600;
        }
        .body-garage-team button[class*="bg-[#D5A64A]"]:hover { filter: brightness(1.1); transform: translateY(-1px); }
        .body-garage-team [class*="fixed inset-0"] {
          position: fixed; inset: 0; z-index: 1000; padding: 20px;
          display: flex; align-items: center; justify-content: center;
          background: rgba(2,6,15,.78) !important; backdrop-filter: blur(8px);
        }
        .body-garage-team [class*="fixed inset-0"] > div {
          width: min(100%, 900px); max-height: min(90vh, 900px); overflow-y: auto;
          background: #171411 !important; color: #F5F0E7 !important;
          border: 1px solid #3A3022 !important; border-radius: 14px !important;
          box-shadow: 0 28px 80px rgba(0,0,0,.62) !important;
        }
        .body-garage-team [class*="fixed inset-0"] > div > div:first-child {
          background: #171411 !important; border-color: #302820 !important;
          padding: 20px 24px !important;
        }
        .body-garage-team [class*="fixed inset-0"] > div > div:not(:first-child) { padding: 22px 24px !important; }
        .body-garage-team [class*="fixed inset-0"] h2 { color: #F5F0E7 !important; font-size: 1.2rem !important; font-weight: 700; }
        .body-garage-team [class*="fixed inset-0"] h3 { color: #E2E8F0 !important; font-size: .95rem !important; }
        .body-garage-team [class*="fixed inset-0"] label { color: #AAB8CA !important; font-size: .78rem; font-weight: 500; }
        .body-garage-team [class*="fixed inset-0"] input,
        .body-garage-team [class*="fixed inset-0"] select { min-height: 42px; padding: 9px 12px !important; }
        .body-garage-team [class*="fixed inset-0"] [class*="border-b"] { border-color: #302820 !important; }
        .body-garage-team [class*="fixed inset-0"] [class*="rounded-lg"] { border-radius: 9px !important; }
        .body-garage-team [class*="fixed inset-0"] [class*="bg-[#171411]"] { background: #302820 !important; }
        .body-garage-team [class*="fixed inset-0"] [class*="text-[#D5A64A]"] { color: #FFC400 !important; }
        .body-garage-team [class*="fixed inset-0"] [class*="bg-[#D5A64A]"] { color: white !important; }
        .body-garage-team [class*="fixed inset-0"] button { border-radius: 8px; }
        .body-garage-team table { border-collapse: separate; border-spacing: 0; }
        .body-garage-team th { color: #8FCBFF; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; font-size: .72rem; }
        .body-garage-team ::-webkit-scrollbar { width: 7px; height: 7px; }
        .body-garage-team ::-webkit-scrollbar-track { background: #100E0B; }
        .body-garage-team ::-webkit-scrollbar-thumb { background: #29496E; border-radius: 20px; }
        .body-garage-team ::-webkit-scrollbar-thumb:hover { background: #D5A64A; }
        @keyframes bg-rise { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 640px) {
          .body-garage-team { min-width: 0; }
          .body-garage-team [class*="fixed inset-0"] { padding: 10px; align-items: flex-start; }
          .body-garage-team [class*="fixed inset-0"] > div { max-height: 95vh; margin: auto 0; }
          .body-garage-team [class*="fixed inset-0"] > div > div:not(:first-child) { padding: 16px !important; }
          .body-garage-team [class*="grid-cols-2"] { grid-template-columns: minmax(0,1fr) !important; }
        }
        /* RC FITNESS DASHBOARD MATCH: charcoal base with balanced gold accents */
        .body-garage-team {
          --bg: #080808; --surface: #151515; --surface-raised: #1B1B1B;
          --accent: #D5A64A; --accent-bright: #FFC400; --accent-orange: #B88935;
          background: transparent !important; color: #F5F0E7 !important;
        }
        /* Summary cards and people cards match the Gym Users page card treatment. */
        .body-garage-team .team-summary-card {
          min-height: 132px !important;
          padding: 18px 20px !important;
          border: 1px solid rgba(213,166,74,.60) !important;
          border-radius: 1.25rem 6px 6px 1.25rem !important;
          background: linear-gradient(135deg, #211C16 0%, #111111 100%) !important;
          color: #F5F0E7 !important;
          box-shadow: 0 8px 22px rgba(0,0,0,.22) !important;
          transition: background .2s ease, border-color .2s ease, box-shadow .2s ease, transform .2s ease !important;
        }
        .body-garage-team .team-summary-card > div {
          display: flex !important;
          flex-direction: row-reverse !important;
          justify-content: flex-end !important;
          align-items: center !important;
          gap: 14px !important;
        }
        .body-garage-team .team-summary-card p:first-child {
          color: #A8A29E !important;
          font-size: 13px !important;
          font-weight: 500 !important;
        }
        .body-garage-team .team-summary-card p:nth-child(2) {
          color: #FFFFFF !important;
          font-size: 30px !important;
          line-height: 1.15 !important;
          font-weight: 700 !important;
          margin-top: 2px !important;
        }
        .body-garage-team .team-summary-card > div > div:last-child {
          width: 40px !important;
          height: 40px !important;
          min-width: 40px !important;
          border-radius: 12px !important;
          background: linear-gradient(135deg, #FFC400 0%, #B9AFA1 55%, #D5A64A 100%) !important;
        }
        .body-garage-team .team-summary-card > div > div:last-child svg {
          width: 22px !important;
          height: 22px !important;
          color: #100E0B !important;
        }
        .body-garage-team .team-summary-card:hover {
          background: linear-gradient(135deg, #302820 0%, #151515 100%) !important;
          border-color: #D5A64A !important;
          box-shadow: 0 12px 28px rgba(0,0,0,.32) !important;
          transform: translateY(-2px);
        }
        .body-garage-team .team-profile-card {
          background: linear-gradient(135deg, #211C16 0%, #111111 100%) !important;
          border: 1px solid rgba(213,166,74,.60) !important;
          outline: none !important;
          border-radius: 1.25rem 6px 6px 1.25rem !important;
          color: #F5F0E7 !important;
          box-shadow: 0 8px 22px rgba(0,0,0,.20) !important;
          transition: background .2s ease, border-color .2s ease, box-shadow .2s ease, transform .2s ease !important;
        }
        .body-garage-team .team-profile-card:hover {
          background: linear-gradient(135deg, #302820 0%, #151515 100%) !important;
          border-color: #D5A64A !important;
          outline: none !important;
          box-shadow: 0 12px 28px rgba(0,0,0,.32) !important;
          transform: translateY(-2px);
        }
        /* All dialogs use the dashboard's charcoal surface and subtle outline */
        .body-garage-team [class*="fixed inset-0"] { background: rgba(0,0,0,.78) !important; backdrop-filter: blur(7px) !important; }
        .body-garage-team [class*="fixed inset-0"] > div {
          background: #151515 !important; border: 1px solid #303030 !important;
          border-radius: 12px !important; box-shadow: 0 26px 80px rgba(0,0,0,.72) !important;
        }
        .body-garage-team [class*="fixed inset-0"] > div > div:first-child {
          background: #111111 !important; border-bottom: 1px solid #303030 !important;
        }
        .body-garage-team [class*="fixed inset-0"] [class*="bg-[#171411]"],
        .body-garage-team [class*="fixed inset-0"] [class*="bg-[#171411]"],
        .body-garage-team [class*="fixed inset-0"] [class*="bg-[#302820]"],
        .body-garage-team [class*="fixed inset-0"] [class*="bg-[#211C16]"] {
          background: #1D1D1D !important; border-color: #343434 !important;
        }
        .body-garage-team input, .body-garage-team select, .body-garage-team textarea,
        .body-garage-team [class*="fixed inset-0"] input,
        .body-garage-team [class*="fixed inset-0"] select,
        .body-garage-team [class*="fixed inset-0"] textarea {
          background: #202020 !important; border: 1px solid #3A3A3A !important;
          color: #F5F0E7 !important; border-radius: 7px !important;
        }
        .body-garage-team input:focus, .body-garage-team select:focus, .body-garage-team textarea:focus {
          border-color: #D5A64A !important; box-shadow: 0 0 0 2px rgba(213,166,74,.16) !important;
        }
        /* Blue is used for primary actions; orange is used for secondary highlights and selected accents */
        .body-garage-team button[class*="bg-[#D5A64A]"],
        .body-garage-team button[class*="bg-[#FFC400]"] {
          background: linear-gradient(110deg,#D5A64A,#FFC400) !important;
          color: #fff !important; border: 1px solid rgba(213,166,74,.35) !important;
        }
        .body-garage-team [class*="text-[#D5A64A]"], .body-garage-team [class*="text-[#FFC400]"] { color: #1597FF !important; }
        .body-garage-team [class*="bg-[#D5A64A]"][class*="bg-opacity"],
        .body-garage-team [class*="bg-[#FFC400]"][class*="bg-opacity"] { background-color: rgba(213,166,74,.16) !important; }
        .body-garage-team [class*="text-[#B88935]"], .body-garage-team [class*="text-[#B88935]"],
        .body-garage-team [class*="text-[#FFC400]"], .body-garage-team [class*="text-[#E6B84A]"] { color: #FFC400 !important; }
        .body-garage-team [class*="bg-[#B88935]"], .body-garage-team [class*="bg-[#FFC400]"],
        .body-garage-team [class*="bg-[#B88935]"], .body-garage-team [class*="bg-[#E6B84A]"] {
          background: linear-gradient(110deg,#B88935,#FFC400) !important; color: #fff !important;
        }
        .body-garage-team [class*="border-[#302820]"], .body-garage-team [class*="border-[#3A3022]"] { border-color: #303030 !important; }
        .body-garage-team [class*="fixed inset-0"] [class*="border-b"] { border-color: #303030 !important; }
        .body-garage-team [class*="fixed inset-0"] [class*="rounded-lg"] { border-radius: 8px !important; }
        .body-garage-team [class*="fixed inset-0"] label { color: #B8B8B8 !important; }
        .body-garage-team [class*="fixed inset-0"] h2 { color: #fff !important; }
        .body-garage-team [class*="fixed inset-0"] h3 { color: #E5E5E5 !important; }
        .body-garage-team [class*="fixed inset-0"] button[class*="bg-[#171411]"],
        .body-garage-team [class*="fixed inset-0"] button[class*="bg-[#151515]"] { background: #202020 !important; border: 1px solid #3A3A3A !important; }
        .body-garage-team [class*="fixed inset-0"] button[class*="bg-[#D5A64A]"] { background: #D5A64A !important; }
        .body-garage-team [class*="fixed inset-0"] button[class*="bg-[#B88935]"],
        .body-garage-team [class*="fixed inset-0"] button[class*="bg-[#FFC400]"] { background: linear-gradient(110deg,#B88935,#FFC400) !important; }
        .body-garage-team ::-webkit-scrollbar-track { background: #101010 !important; }
        .body-garage-team ::-webkit-scrollbar-thumb { background: #454545 !important; }
        .body-garage-team ::-webkit-scrollbar-thumb:hover { background: #D5A64A !important; }
        @media (prefers-reduced-motion: reduce) { .body-garage-team *, .body-garage-team *::before, .body-garage-team *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
      `}</style>

      {/* Access Denied Section */}
      {isAccessDenied && (
        <AccessDenied 
          message={accessDeniedMessage}
          icon={<UserCheck className="h-8 w-8 text-[#D5A64A]" />}
        />
      )}

      {/* Main Content - Hidden when access is denied */}
      {!isAccessDenied && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <button
          onClick={() => {
            setActiveTab('trainers');
            setSelectedRole('All Roles');
          }}
          className="team-summary-card bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg transition-all hover:from-[#302820] hover:to-[#151515] hover:border-opacity-80 hover:shadow-xl w-full text-left"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">Trainers</p>
              <p className="text-3xl font-bold text-white mt-2">{totalTrainers}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #D5A64A 0%, #7B8794 52%, #B88935 100%)' }}>
              <UserCheck className="h-6 w-6 text-[#100E0B]" />
            </div>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveTab('staff');
            // Toggle logic: if current role is Admin, reset to 'All Roles', otherwise set to 'Admin'
            setSelectedRole(selectedRole === 'Admin' ? 'All Roles' : 'Admin');
          }}
          className={`team-summary-card bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg transition-all hover:from-[#302820] hover:to-[#151515] hover:border-opacity-80 hover:shadow-xl w-full text-left ${selectedRole === 'Admin'
              ? 'ring-2 ring-[#D5A64A]/50'
              : ''
            }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">Admins</p>
              <p className="text-3xl font-bold text-white mt-2">{totalAdmins}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #D5A64A 0%, #7B8794 52%, #B88935 100%)' }}>
              <Settings className="h-6 w-6 text-[#100E0B]" />
            </div>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveTab('staff');
            // Toggle logic: if current role is Manager, reset to 'All Roles', otherwise set to 'Manager'
            setSelectedRole(selectedRole === 'Manager' ? 'All Roles' : 'Manager');
          }}
          className={`team-summary-card bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg transition-all hover:from-[#302820] hover:to-[#151515] hover:border-opacity-80 hover:shadow-xl w-full text-left ${selectedRole === 'Manager'
              ? 'ring-2 ring-[#D5A64A]/50'
              : ''
            }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">Managers</p>
              <p className="text-3xl font-bold text-white mt-2">{totalManagers}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #D5A64A 0%, #7B8794 52%, #B88935 100%)' }}>
              <Award className="h-6 w-6 text-[#100E0B]" />
            </div>
          </div>
        </button>

        <button
          onClick={() => {
            setActiveTab('staff');
            // Toggle logic: if current role is Receptionist, reset to 'All Roles', otherwise set to 'Receptionist'
            setSelectedRole(selectedRole === 'Receptionist' ? 'All Roles' : 'Receptionist');
          }}
          className={`team-summary-card bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg transition-all hover:from-[#302820] hover:to-[#151515] hover:border-opacity-80 hover:shadow-xl w-full text-left ${selectedRole === 'Receptionist'
              ? 'ring-2 ring-[#D5A64A]/50'
              : ''
            }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm font-medium">Receptionists</p>
              <p className="text-3xl font-bold text-white mt-2">{totalReceptionists}</p>
            </div>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #D5A64A 0%, #7B8794 52%, #B88935 100%)' }}>
              <User className="h-6 w-6 text-[#100E0B]" />
            </div>
          </div>
        </button>
      </div>

      {/* Tabs and Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between mb-6">
        <div className="flex border-b border-[#3A3022] mb-4 sm:mb-0">
          <button
            onClick={() => {
              setActiveTab('trainers');
              setSelectedSpecialty('All Specialties');
              setSelectedRole('All Roles');
              setSelectedStatus('All Status');
              setSelectedBranchState('All Branches');
            }}
            className={`px-6 py-3 font-medium ${activeTab === 'trainers'
                ? 'border-b-2 border-[#3A3022] text-[#D5A64A]'
                : 'text-gray-400 hover:text-white'
              }`}
          >
            Trainers
          </button>
          <button
            onClick={() => {
              setActiveTab('staff');
              setSelectedSpecialty('All Specialties');
              setSelectedRole('All Roles');
              setSelectedStatus('All Status');
              setSelectedBranchState('All Branches');
            }}
            className={`px-6 py-3 font-medium ${activeTab === 'staff'
                ? 'border-b-2 border-[#3A3022] text-[#D5A64A]'
                : 'text-gray-400 hover:text-white'
              }`}
          >
            Staff Members
          </button>
        </div>

        <div className="flex space-x-4">
          <button
            onClick={() => setShowAddStaffModal(true)}
            className="bg-gradient-to-r from-[#D5A64A] to-[#B88935] hover:brightness-110 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center space-x-2 shadow-md"
          >
            <Plus className="h-5 w-5" />
            <span>Add Staff</span>
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="bg-gradient-to-r from-[#D5A64A] to-[#B88935] hover:brightness-110 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center space-x-2 shadow-md"
          >
            <Plus className="h-5 w-5" />
            <span>Add Trainer</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg mb-6">
        {/* Branch Filter Indicator */}
        {selectedBranch !== 'All Branches' && accessibleBranchesCount > 1 && (
          <div className="mb-4 p-3 bg-[#D5A64A] bg-opacity-10 border border-[#3A3022] border-opacity-50 rounded-lg">
            <p className="text-[#D5A64A] text-sm font-medium">
              🏢 Filtering by branch: <span className="font-bold">{selectedBranch}</span>
              <span className="text-gray-300 ml-2">(Use navbar dropdown to change branch)</span>
            </p>
          </div>
        )}

        <div className="flex flex-col md:flex-row space-y-4 md:space-y-0 md:space-x-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
            <input
              type="text"
              placeholder={activeTab === 'trainers' ? "Search trainers..." : "Search staff..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
            />
          </div>
          <div className="flex space-x-3">
            <button
              onClick={() => setShowFilterModal(true)}
              className={`px-5 py-3 bg-gradient-to-r from-[#302820] to-[#302820] text-white border border-[#3A3022] rounded-lg hover:from-[#302820] hover:to-[#333333] focus:ring-2 focus:ring-[#D5A64A] flex items-center space-x-2 transition-all duration-200 shadow-md ${(selectedSpecialty !== 'All Specialties' ||
                  selectedRole !== 'All Roles' ||
                  selectedStatus !== 'All Status' ||
                  selectedBranchState !== 'All Branches' ||
                  selectedExperienceRange !== 'All Experience' ||
                  selectedAvailabilityDays !== 'All Days') ? 'border-[#3A3022] border-opacity-80' : ''
                }`}
            >
              <Filter className="h-5 w-5 text-[#D5A64A]" />
              <span>Filters</span>
              {(selectedSpecialty !== 'All Specialties' ||
                selectedRole !== 'All Roles' ||
                selectedStatus !== 'All Status' ||
                selectedBranchState !== 'All Branches' ||
                selectedExperienceRange !== 'All Experience' ||
                selectedAvailabilityDays !== 'All Days') && (
                  <span className="flex h-6 w-6 items-center justify-center bg-gradient-to-r from-[#D5A64A] to-[#FFC400] text-white text-xs font-bold rounded-full shadow-lg ml-1">
                    {[
                      selectedSpecialty !== 'All Specialties',
                      selectedRole !== 'All Roles',
                      selectedStatus !== 'All Status',
                      selectedBranchState !== 'All Branches',
                      selectedExperienceRange !== 'All Experience',
                      selectedAvailabilityDays !== 'All Days'
                    ].filter(Boolean).length}
                  </span>
                )}
            </button>
          </div>
        </div>
      </div>

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-gradient-to-b from-[#151515] to-[#302820] rounded-xl shadow-xl border border-[#3A3022] w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-[#3A3022] p-6">
              <div className="flex items-center">
                <Filter className="h-5 w-5 text-[#D5A64A] mr-2" />
                <h3 className="text-xl font-bold text-white">Filter Options</h3>
              </div>
              <button
                onClick={() => setShowFilterModal(false)}
                className="text-gray-400 hover:text-white rounded-full hover:bg-[#D5A64A] bg-opacity-20 p-1 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Status Filter */}
                <div>
                  <h4 className="text-white font-medium mb-3 flex items-center">
                    <span className="w-3 h-3 rounded-full mr-2 bg-gradient-to-r from-green-400 via-yellow-400 to-red-400"></span>
                    Status
                  </h4>
                  <div className="relative">
                    <select
                      value={selectedStatus}
                      onChange={(e) => setSelectedStatus(e.target.value)}
                      className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-[#3A3022] appearance-none"
                    >
                      <option value="All Status">All Status</option>
                      <option value="Active">Active</option>
                      <option value="OnLeave">On Leave</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Branch Filter (if not selected in navbar) */}
                {selectedBranch === 'All Branches' && (
                  <div>
                    <h4 className="text-white font-medium mb-3 flex items-center">
                      <span className="w-3 h-3 rounded-full mr-2 bg-[#D5A64A]"></span>
                      Branch
                    </h4>
                    <div className="relative">
                      <select
                        value={selectedBranch}
                        onChange={(e) => setSelectedBranchState(e.target.value)}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-[#3A3022] appearance-none"
                      >
                        <option value="All Branches">All Branches</option>
                        {branches.map((branch) => (
                          <option key={branch.id} value={branch.name}>{branch.name}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}

                {/* Role Filter (for Staff tab) */}
                {activeTab === 'staff' && (
                  <div className="mt-5">
                    <h4 className="text-white font-medium mb-3 flex items-center">
                      <span className="w-3 h-3 rounded-full mr-2 bg-[#D5A64A]"></span>
                      Role
                    </h4>
                    <div className="relative">
                      <select
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-[#3A3022] appearance-none"
                      >
                        {['All Roles', 'Admin', 'Manager', 'Receptionist'].map((role) => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}

                {/* Specialty Filter (for Trainers tab) */}
                {activeTab === 'trainers' && (
                  <div className="mt-5">
                    <h4 className="text-white font-medium mb-3 flex items-center">
                      <span className="w-3 h-3 rounded-full mr-2 bg-[#D5A64A]"></span>
                      Specialty
                    </h4>
                    <div className="relative">
                      <select
                        value={selectedSpecialty}
                        onChange={(e) => setSelectedSpecialty(e.target.value)}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-[#3A3022] appearance-none"
                      >
                        {['All Specialties', 'Strength Training', 'Yoga & Pilates', 'CrossFit & HIIT', 'Cardio & Dance'].map((specialty) => (
                          <option key={specialty} value={specialty}>{specialty}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}

                {/* Experience Range Filter (for Trainers tab) */}
                {activeTab === 'trainers' && (
                  <div className="mt-5">
                    <h4 className="text-white font-medium mb-3 flex items-center">
                      <span className="w-3 h-3 rounded-full mr-2 bg-[#D5A64A]"></span>
                      Experience Range
                    </h4>
                    <div className="relative">
                      <select
                        value={selectedExperienceRange}
                        onChange={(e) => setSelectedExperienceRange(e.target.value)}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-[#3A3022] appearance-none"
                      >
                        {['All Experience', '0-2 years', '3-5 years', '6+ years'].map((range) => (
                          <option key={range} value={range}>{range}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </div>
                    </div>
                  </div>
                )}

                {/* Availability Days Filter */}
                <div className="mt-5">
                  <h4 className="text-white font-medium mb-3 flex items-center">
                    <span className="w-3 h-3 rounded-full mr-2 bg-[#D5A64A]"></span>
                    Availability Days
                  </h4>
                  <div className="relative">
                    <select
                      value={selectedAvailabilityDays}
                      onChange={(e) => setSelectedAvailabilityDays(e.target.value)}
                      className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-[#3A3022] appearance-none"
                    >
                      {['All Days', 'Mon-Fri', 'Sat-Sun', 'Weekends Only'].map((days) => (
                        <option key={days} value={days}>{days}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 pointer-events-none">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end space-x-4 border-t border-[#3A3022] pt-6">
                <button
                  onClick={() => {
                    // Reset all filters to default values
                    setSelectedSpecialty('All Specialties');
                    setSelectedRole('All Roles');
                    setSelectedStatus('All Status');
                    setSelectedBranchState('All Branches');
                    setSelectedExperienceRange('All Experience');
                    setSelectedAvailabilityDays('All Days');
                    // Show success toast for feedback
                    setToastMessage('All filters have been reset');
                    setToastType('success');
                    setShowToast(true);
                  }}
                  className="px-6 py-2.5 bg-[#171411] text-white border border-[#3A3022] rounded-lg hover:bg-[#171411] transition-all duration-200 shadow-md flex items-center justify-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Reset All
                </button>
                <button
                  onClick={() => setShowFilterModal(false)}
                  className="px-8 py-2.5 bg-gradient-to-r from-[#D5A64A] to-[#B88935] text-white font-semibold rounded-lg hover:from-[#0069D9] hover:to-[#F04B00] transition-all duration-200 shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Apply Filters
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trainers Grid */}
      {activeTab === 'trainers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(isLoadingTrainers || isPreloadingData) ? (
            // Loading state
            <div className="col-span-full flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3A3022] mx-auto mb-4"></div>
                <p className="text-gray-400">{isPreloadingData ? 'Loading data for seamless experience...' : 'Loading trainers...'}</p>
              </div>
            </div>
          ) : filteredTrainers.length === 0 ? (
            // No trainers found state
            <div className="col-span-full flex items-center justify-center py-12">
              <div className="text-center">
                <p className="text-gray-400 text-lg mb-2">
                  {selectedBranch !== 'All Branches' ? 'No data available' : 'No trainers found'}
                </p>
                <p className="text-gray-500 text-sm">
                  {selectedBranch !== 'All Branches' 
                    ? `No trainers found in ${selectedBranch}. Select a different branch or add new trainers.`
                    : 'Try adjusting your filters or add new trainers'}
                </p>
              </div>
            </div>
          ) : (
            // Trainers grid
            filteredTrainers.map((trainer) => (
              <div key={trainer.id} className="team-profile-card bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg hover:from-[#302820] hover:to-[#151515] hover:border-opacity-80 hover:shadow-xl transition-all duration-200">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-[#D5A64A] rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-xl">{trainer.avatar}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-white">{trainer.name}</h3>
                      <span
                        className={trainer.status?.toLowerCase() === 'active'
                          ? 'inline-flex items-center gap-1.5 px-5 py-2 rounded-full border border-[#D5A64A] bg-[#D5A64A]/10 text-[#FFC400] text-sm font-semibold'
                          : `px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(trainer.status)}`}
                      >
                        {trainer.status?.toLowerCase() === 'active' ? '✓ Active' : trainer.status}
                      </span>
                    </div>
                    <p className="text-gray-400 text-sm">{trainer.specialty}</p>
                  </div>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Branch:</span>
                    <span className="text-white font-medium text-sm">{trainer.branch}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Joined:</span>
                    <span className="text-white font-medium text-sm">{new Date(trainer.joinDate).toLocaleDateString()}</span>
                  </div>
                  {trainer.dateOfBirth && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400 text-sm">DOB:</span>
                      <span className="text-white font-medium text-sm">{new Date(trainer.dateOfBirth).toLocaleDateString()}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Assigned Members:</span>
                    <span className="text-white font-medium text-sm">{trainer.assignedMembers}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[#3A3022]">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => openTrainerModal(trainer)}
                      className="p-2 text-gray-400 hover:text-[#D5A64A] hover:bg-[#171411] rounded-lg transition-colors duration-200"
                      title="View Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openEditModal(trainer)}
                      className="p-2 text-gray-400 hover:text-[#D5A64A] hover:bg-[#171411] rounded-lg transition-colors duration-200"
                      title="Edit"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    onClick={() => {
                      setSelectedTrainer(trainer);
                      setShowScheduleModal(true);
                    }}
                    className="text-[#D5A64A] hover:text-[#6AB732] font-medium text-sm flex items-center"
                  >
                    <Calendar className="h-4 w-4 mr-1" />
                    View Schedule
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Staff Grid */}
      {activeTab === 'staff' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(isLoadingStaff || isPreloadingData) ? (
            // Loading state
            <div className="col-span-full flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3A3022] mx-auto mb-4"></div>
                <p className="text-gray-400">{isPreloadingData ? 'Loading data for seamless experience...' : 'Loading staff members...'}</p>
              </div>
            </div>
          ) : filteredStaff.length === 0 ? (
            // No staff found state
            <div className="col-span-full flex items-center justify-center py-12">
              <div className="text-center">
                <p className="text-gray-400 text-lg mb-2">No staff members found</p>
                <p className="text-gray-500 text-sm">Try adjusting your filters or add new staff members</p>
              </div>
            </div>
          ) : (
            // Staff grid
            filteredStaff.map((staffMember) => (
              <div key={staffMember.id} className="team-profile-card bg-gradient-to-br from-[#211C16] to-[#111111] border border-[#D5A64A]/60 p-6 rounded-tl-[1.25rem] rounded-tr-md rounded-bl-md rounded-br-[1.25rem] shadow-lg hover:from-[#302820] hover:to-[#151515] hover:border-opacity-80 hover:shadow-xl transition-all duration-200">
                <div className="flex items-center space-x-4 mb-4">
                  <div className="w-16 h-16 bg-[#D5A64A] rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-xl">{staffMember.avatar}</span>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-white">{staffMember.name}</h3>
                    <p className="text-gray-400 text-sm">{staffMember.role}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(staffMember.status)}`}>
                    {staffMember.status}
                  </span>
                </div>

                <div className="space-y-3 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Branch:</span>
                    <span className="text-white font-medium text-sm">{staffMember.branch}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Email:</span>
                    <span className="text-white font-medium text-sm">{staffMember.email || 'N/A'}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Phone:</span>
                    <span className="text-white font-medium text-sm">{staffMember.phone}</span>
                  </div>
                  {staffMember.dateOfBirth && (
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400 text-sm">DOB:</span>
                      <span className="text-white font-medium text-sm">{staffMember.dateOfBirth}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400 text-sm">Join Date:</span>
                    <span className="text-white font-medium text-sm">{staffMember.joinDate}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-[#3A3022]">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => openStaffModal(staffMember)}
                      className="p-2 text-gray-400 hover:text-[#D5A64A] hover:bg-[#171411] rounded-lg transition-colors duration-200"
                      title="View Details"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => openEditStaffModal(staffMember)}
                      className="p-2 text-gray-400 hover:text-[#D5A64A] hover:bg-[#171411] rounded-lg transition-colors duration-200"
                      title="Edit"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add New Trainer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#171411] rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#3A3022]">
            <div className="px-6 py-5 border-b border-[#3A3022] bg-gradient-to-r from-[#211C16] via-[#171411] to-[#21170F] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-xl font-bold text-white">Add New Trainer</h2>
                <p className="text-xs text-gray-400 mt-1">Enter personal details and professional information</p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-gray-400 hover:text-white hover:bg-white/5 rounded-lg p-2 text-2xl leading-none transition-colors"
              >
                ×
              </button>
            </div>

            <div className="p-5 md:p-6 overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Personal Information */}
                <section className="rounded-xl border border-[#3A3022] bg-[#171411] p-5">
                  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#3A3022]">
                    <div className="h-9 w-9 rounded-lg bg-[#D5A64A]/15 flex items-center justify-center">
                      <User className="h-5 w-5 text-[#E6B84A]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">Personal Information</h3>
                      <p className="text-xs text-gray-500">Basic contact and profile details</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Full Name <span className="text-[#FFC400]">*</span></label>
                      <input type="text" name="name" value={newTrainer.name} onChange={handleInputChange} placeholder="Enter full name" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" required />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Email Address</label>
                      <input type="email" name="email" value={newTrainer.email} onChange={handleInputChange} placeholder="Enter email address (optional)" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Phone Number <span className="text-[#FFC400]">*</span></label>
                      <input type="tel" name="phone" value={newTrainer.phone} onChange={handleInputChange} placeholder="Enter 10-digit phone number" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" required />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Date of Birth</label>
                      <CustomCalendar value={newTrainer.dob} onChange={(date) => handleInputChange({ target: { name: 'dob', value: date } } as any)} placeholder="Select date of birth" />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Gender <span className="text-[#FFC400]">*</span></label>
                      <select name="gender" value={newTrainer.gender} onChange={handleInputChange} className="w-full px-4 py-3 bg-[#100E0B] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none" required>
                        <option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
                      </select>
                    </div>
                    {branches.length > 1 && (
                      <div className="flex flex-col">
                        <label className="text-gray-300 text-xs font-medium mb-2">Branch <span className="text-[#FFC400]">*</span></label>
                        <select name="branch" value={newTrainer.branch} onChange={handleInputChange} className="w-full px-4 py-3 bg-[#100E0B] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none" required>
                          {(() => {
                            console.log('Rendering branch dropdown. isLoadingBranches:', isLoadingBranches, 'branches:', branches, 'branches.length:', branches.length);
                            if (isLoadingBranches) return <option value="">Loading branches...</option>;
                            if (branches.length > 0) return branches.map((branch) => <option key={branch.id} value={branch.name}>{branch.name}</option>);
                            return <option value="">No branches available</option>;
                          })()}
                        </select>
                      </div>
                    )}
                    {branches.length === 1 && <input type="hidden" name="branch" value={newTrainer.branch} />}
                  </div>
                </section>

                {/* Professional Information */}
                <section className="rounded-xl border border-[#3A3022] bg-[#171411] p-5">
                  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#3A3022]">
                    <div className="h-9 w-9 rounded-lg bg-[#B88935]/15 flex items-center justify-center">
                      <Award className="h-5 w-5 text-[#FFC400]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-white">Professional Details</h3>
                      <p className="text-xs text-gray-500">Training expertise and working schedule</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Specialty <span className="text-[#FFC400]">*</span></label>
                      <select name="specialty" value={newTrainer.specialty} onChange={handleInputChange} className="w-full px-4 py-3 bg-[#100E0B] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none" required>
                        <option value="Strength Training">Strength Training</option><option value="Yoga & Pilates">Yoga & Pilates</option><option value="CrossFit & HIIT">CrossFit & HIIT</option><option value="Cardio & Dance">Cardio & Dance</option><option value="Nutrition">Nutrition</option>
                      </select>
                    </div>
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Experience (Years)</label>
                      <input type="text" name="experience" value={newTrainer.experience} onChange={handleInputChange} placeholder="Enter years of experience" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-gray-300 text-xs font-medium mb-2">Certifications</label>
                      <input type="text" name="certifications" value={newTrainer.certifications} onChange={handleInputChange} placeholder="Enter certifications (comma separated, optional)" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-gray-300 text-xs font-medium">Availability</label>
                        <span className="text-[10px] text-gray-500">Select working days</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(newTrainer.availability).map(([day, dayValue]) => (
                          <div key={day} className={`rounded-lg border p-3 transition-colors ${dayValue.selected ? 'border-[#D5A64A]/60 bg-[#D5A64A]/10' : 'border-[#3A3022] bg-[#100E0B]'}`}>
                            <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-200">
                              <input type="checkbox" checked={dayValue.selected} onChange={(e) => handleTrainerAvailabilityChange(day, 'selected', e.target.checked)} className="h-4 w-4 rounded accent-[#D5A64A]" />
                              <span className="font-medium">{day.charAt(0).toUpperCase() + day.slice(1)}</span>
                              {dayValue.selected && <span className="ml-auto text-[10px] text-[#E6B84A]">Selected</span>}
                            </label>
                            {dayValue.selected && (
                              <div className="mt-3 flex items-center gap-2">
                                <select value={dayValue.startTime} onChange={(e) => handleTrainerAvailabilityChange(day, 'startTime', e.target.value)} className="min-w-0 flex-1 px-2 py-2 bg-[#211C16] text-white border border-[#3A3022] rounded-md text-xs focus:border-[#D5A64A] outline-none">
                                  {Array.from({ length: 24 }).map((_, i) => <option key={`start-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>{`${i.toString().padStart(2, '0')}:00`}</option>)}
                                </select>
                                <span className="text-[10px] text-gray-500">to</span>
                                <select value={dayValue.endTime} onChange={(e) => handleTrainerAvailabilityChange(day, 'endTime', e.target.value)} className="min-w-0 flex-1 px-2 py-2 bg-[#211C16] text-white border border-[#3A3022] rounded-md text-xs focus:border-[#D5A64A] outline-none">
                                  {Array.from({ length: 24 }).map((_, i) => <option key={`end-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>{`${i.toString().padStart(2, '0')}:00`}</option>)}
                                </select>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-3">Choose the days the trainer is available and set the working hours for each day.</p>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#3A3022] bg-[#171411] flex justify-end space-x-4 shrink-0">
              <button onClick={() => setShowAddModal(false)} className="px-6 py-3 bg-[#171411] border border-[#3A3022] text-gray-300 rounded-lg hover:border-[#D5A64A] hover:text-white hover:bg-[#211C16] transition-all duration-200">Cancel</button>
              <button onClick={handleAddTrainer} disabled={isSavingTrainer} className={`px-6 py-3 rounded-lg transition-all duration-300 flex items-center justify-center space-x-2 font-medium
                    ${isSavingTrainer
                      ? 'bg-gradient-to-r from-[#D5A64A]/70 to-[#B88935]/70 text-white cursor-not-allowed opacity-70'
                      : 'bg-gradient-to-r from-[#D5A64A] to-[#B88935] hover:brightness-110 hover:scale-[1.02] text-white shadow-lg shadow-[#D5A64A]/10'}`}>
                {isSavingTrainer ? <><div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black"></div><span>Adding...</span></> : <span>Add Trainer</span>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Trainer Detail Modal */}
      {showModal && selectedTrainer && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#151515] rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-[#3A3022]">
            <div className="p-6 border-b border-[#3A3022]">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 bg-[#D5A64A] rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-2xl">{selectedTrainer.avatar}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center">
                      <h2 className="text-2xl font-bold text-white mr-8">{selectedTrainer.name}</h2>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedTrainer.status)}`}>
                        {selectedTrainer.status === 'OnLeave' ? 'On Leave' : selectedTrainer.status}
                      </span>
                    </div>
                    <p className="text-gray-400">{selectedTrainer.specialty}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Personal Information
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-200">{selectedTrainer.phone}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <span className="text-white">{selectedTrainer.email || 'N/A'}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <span className="text-white">Branch: {selectedTrainer.branch}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="text-white">Joined: {new Date(selectedTrainer.joinDate).toLocaleDateString()}</span>
                    </div>
                    {selectedTrainer.dateOfBirth && (
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span className="text-white">Date of Birth: {new Date(selectedTrainer.dateOfBirth).toLocaleDateString()}</span>
                      </div>
                    )}
                    {selectedTrainer.gender && (
                      <div className="flex items-center space-x-3">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-white">Gender: {selectedTrainer.gender}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Professional Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Award className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Professional Details
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <span className="text-gray-400 text-sm">Specialty:</span>
                      <p className="text-white font-medium">{selectedTrainer.specialty}</p>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Experience:</span>
                      <p className="text-white font-medium">{selectedTrainer.experience}</p>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Certifications:</span>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selectedTrainer.certifications.map((cert: string, index: number) => (
                          <span key={index} className="px-3 py-1 bg-[#171411] text-[#D5A64A] border border-[#3A3022] rounded-full text-sm">
                            {cert}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400">Assigned Members:</span>
                      <span className="text-white font-medium">{selectedTrainer.assignedMembers}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Availability:</span>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedTrainer.availability.split(', ').map((timeSlot: string, index: number) => (
                          <div key={index} className="flex items-center space-x-2 bg-[#171411] px-3 py-2 rounded-lg border border-[#3A3022]">
                            <span className="text-[#D5A64A] font-medium">{timeSlot.split(': ')[0]}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-white">{timeSlot.split(': ')[1]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              <div className="mt-8 flex justify-end">
                <button
                  onClick={() => {
                    // Close the view details modal
                    setShowModal(false);
                    // Use the existing openEditModal function to properly set up the edit modal
                    openEditModal(selectedTrainer);
                  }}
                  className="px-6 py-3 border border-gray-600 text-gray-300 rounded-lg hover:bg-gray-800 transition-colors duration-200 hover:text-white"
                >
                  Edit Trainer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Trainer Modal */}
      {showEditModal && editTrainer && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#151515] rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-[#3A3022]">
            <div className="p-6 border-b border-[#3A3022]">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Edit Trainer</h2>
                <button
                  onClick={() => setShowEditModal(false)}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Personal Information
                  </h3>
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editTrainer.name || ''}
                        onChange={(e) => setEditTrainer({ ...editTrainer, name: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Email Address</label>
                      <input
                        type="email"
                        value={editTrainer.email || ''}
                        onChange={(e) => setEditTrainer({ ...editTrainer, email: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={editTrainer.phone || ''}
                        onChange={(e) => setEditTrainer({ ...editTrainer, phone: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Date of Birth</label>
                      <CustomCalendar
                        value={editTrainer.dateOfBirth ? new Date(editTrainer.dateOfBirth).toISOString().split('T')[0] : ''}
                        onChange={(date) => setEditTrainer({ ...editTrainer, dateOfBirth: date })}
                        placeholder="Select date of birth"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Gender</label>
                      <select
                        value={editTrainer.gender || 'Male'}
                        onChange={(e) => setEditTrainer({ ...editTrainer, gender: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Branch *</label>
                      <select
                        value={editTrainer.branchId || ''}
                        onChange={(e) => {
                          const selectedBranchId = parseInt(e.target.value);
                          const selectedBranch = branches.find(b => b.id === selectedBranchId);
                          console.log('Selected branch ID:', selectedBranchId, 'Selected branch:', selectedBranch);
                          setEditTrainer({
                            ...editTrainer,
                            branchId: selectedBranchId,
                            branch: selectedBranch ? selectedBranch.name : ''
                          });
                        }}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                        required
                      >
                        <option value="">Select a branch</option>
                        {branches && branches.length > 0 ? (
                          branches.map((branch) => (
                            <option key={branch.id} value={branch.id}>{branch.name}</option>
                          ))
                        ) : (
                          <option value="" disabled>Loading branches...</option>
                        )}
                      </select>
                      {branches && branches.length === 0 && (
                        <span className="text-yellow-500 text-xs mt-1">No branches available. Branches may still be loading.</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Professional Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Award className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Professional Details
                  </h3>
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Specialty *</label>
                      <select
                        value={editTrainer.specialty}
                        onChange={(e) => setEditTrainer({ ...editTrainer, specialty: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                        required
                      >
                        <option value="Strength Training">Strength Training</option>
                        <option value="Yoga & Pilates">Yoga & Pilates</option>
                        <option value="CrossFit & HIIT">CrossFit & HIIT</option>
                        <option value="Cardio & Dance">Cardio & Dance</option>
                        <option value="Nutrition">Nutrition</option>
                      </select>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Experience *</label>
                      <input
                        type="text"
                        value={editTrainer.experience}
                        onChange={(e) => setEditTrainer({ ...editTrainer, experience: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                        required
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Certifications</label>
                      <input
                        type="text"
                        value={editTrainer.certifications ? editTrainer.certifications.join(', ') : ''}
                        onChange={(e) => setEditTrainer({ ...editTrainer, certifications: e.target.value.split(', ') })}
                        placeholder="Enter certifications (comma separated)"
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-3">Availability *</label>
                      <div className="bg-[#171411] border border-[#3A3022] rounded-lg p-4">
                        <div className="space-y-3">
                          {Object.entries(editTrainer.availabilityObj || parseAvailability(editTrainer.availability as string)).map(([day, dayValue]: [string, any]) => (
                            <div key={day} className="flex flex-wrap items-center gap-3">
                              <label className="flex items-center w-[120px] cursor-pointer text-gray-300 hover:text-white">
                                <input
                                  type="checkbox"
                                  checked={dayValue.selected}
                                  onChange={(e) => {
                                    const updatedAvailability = {
                                      ...editTrainer.availabilityObj || parseAvailability(editTrainer.availability),
                                      [day]: {
                                        ...(editTrainer.availabilityObj || parseAvailability(editTrainer.availability))[day as keyof AvailabilityObject],
                                        selected: e.target.checked
                                      }
                                    };
                                    setEditTrainer({
                                      ...editTrainer,
                                      availabilityObj: updatedAvailability,
                                      availability: formatAvailability(updatedAvailability)
                                    });
                                  }}
                                  className="rounded text-[#D5A64A] h-4 w-4 focus:ring-[#D5A64A] focus:ring-offset-gray-800 mr-2"
                                />
                                {day.charAt(0).toUpperCase() + day.slice(1)}
                              </label>
                              {dayValue.selected && (
                                <div className="flex items-center space-x-2">
                                  <select
                                    value={dayValue.startTime}
                                    onChange={(e) => {
                                      const updatedAvailability = {
                                        ...editTrainer.availabilityObj || parseAvailability(editTrainer.availability),
                                        [day]: {
                                          ...(editTrainer.availabilityObj || parseAvailability(editTrainer.availability))[day as keyof AvailabilityObject],
                                          startTime: e.target.value
                                        }
                                      };
                                      setEditTrainer({
                                        ...editTrainer,
                                        availabilityObj: updatedAvailability,
                                        availability: formatAvailability(updatedAvailability)
                                      });
                                    }}
                                    className="px-3 py-1.5 bg-[#151515] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent text-sm"
                                  >
                                    {Array.from({ length: 24 }).map((_, i) => (
                                      <option key={`start-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>
                                        {`${i.toString().padStart(2, '0')}:00`}
                                      </option>
                                    ))}
                                  </select>
                                  <span className="text-gray-400">to</span>
                                  <select
                                    value={dayValue.endTime}
                                    onChange={(e) => {
                                      const updatedAvailability = {
                                        ...editTrainer.availabilityObj || parseAvailability(editTrainer.availability),
                                        [day]: {
                                          ...(editTrainer.availabilityObj || parseAvailability(editTrainer.availability))[day as keyof AvailabilityObject],
                                          endTime: e.target.value
                                        }
                                      };
                                      setEditTrainer({
                                        ...editTrainer,
                                        availabilityObj: updatedAvailability,
                                        availability: formatAvailability(updatedAvailability)
                                      });
                                    }}
                                    className="px-3 py-1.5 bg-[#151515] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent text-sm"
                                  >
                                    {Array.from({ length: 24 }).map((_, i) => (
                                      <option key={`end-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>
                                        {`${i.toString().padStart(2, '0')}:00`}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 text-xs text-gray-400">
                          Select days and set working hours for trainer availability
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Status</label>
                      <select
                        value={editTrainer.status}
                        onChange={(e) => setEditTrainer({ ...editTrainer, status: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      >
                        <option value="Active">Active</option>
                        <option value="OnLeave">On Leave</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end space-x-4">
                <button
                  onClick={() => setShowEditModal(false)}
                  className="px-6 py-3 bg-[#171411] border border-[#3A3022] text-gray-300 rounded-lg hover:border-[#D5A64A] hover:text-white hover:bg-[#211C16] transition-all duration-200"
                  disabled={isSavingTrainerEdit}
                >
                  Cancel
                </button>
                <button
                  onClick={handleEditTrainer}
                  disabled={isSavingTrainerEdit}
                  className={`px-6 py-3 bg-gradient-to-r from-[#D5A64A] to-[#B88935] text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2 shadow-lg shadow-[#D5A64A]/10 ${isSavingTrainerEdit
                      ? 'opacity-70 cursor-not-allowed'
                      : 'hover:brightness-110 hover:scale-[1.02]'
                    }`}
                >
                  {isSavingTrainerEdit && (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-black border-t-transparent"></div>
                  )}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAddStaffModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#171411] rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-[#3A3022]">
            <div className="px-6 py-5 border-b border-[#3A3022] bg-gradient-to-r from-[#211C16] via-[#171411] to-[#21170F] flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-xl font-bold text-white">Add New Staff</h2>
                <p className="text-xs text-gray-400 mt-1">Enter personal details and staff role information</p>
              </div>
              <button onClick={() => setShowAddStaffModal(false)} className="text-gray-400 hover:text-white hover:bg-white/5 rounded-lg p-2 text-2xl leading-none transition-colors">×</button>
            </div>

            <div className="p-5 md:p-6 overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* Personal Information */}
                <section className="rounded-xl border border-[#3A3022] bg-[#171411] p-5">
                  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#3A3022]">
                    <div className="h-9 w-9 rounded-lg bg-[#D5A64A]/15 flex items-center justify-center"><User className="h-5 w-5 text-[#E6B84A]" /></div>
                    <div><h3 className="text-sm font-semibold text-white">Personal Information</h3><p className="text-xs text-gray-500">Basic contact and profile details</p></div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-col"><label className="text-gray-300 text-xs font-medium mb-2">Full Name <span className="text-[#FFC400]">*</span></label><input type="text" name="name" value={newStaff.name} onChange={handleStaffInputChange} placeholder="Enter full name" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" required /></div>
                    <div className="flex flex-col"><label className="text-gray-300 text-xs font-medium mb-2">Email Address</label><input type="email" name="email" value={newStaff.email} onChange={handleStaffInputChange} placeholder="Enter email address (optional)" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" /></div>
                    <div className="flex flex-col"><label className="text-gray-300 text-xs font-medium mb-2">Phone Number <span className="text-[#FFC400]">*</span></label><input type="tel" name="phone" value={newStaff.phone} onChange={handleStaffInputChange} placeholder="Enter 10-digit phone number" className="w-full px-4 py-3 bg-[#100E0B] text-white placeholder:text-gray-500 border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none transition-colors" required /></div>
                    <div className="flex flex-col"><label className="text-gray-300 text-xs font-medium mb-2">Date of Birth</label><CustomCalendar value={newStaff.dob} onChange={(date) => handleStaffInputChange({ target: { name: 'dob', value: date } } as any)} placeholder="Select date of birth" /></div>
                    <div className="flex flex-col"><label className="text-gray-300 text-xs font-medium mb-2">Gender <span className="text-[#FFC400]">*</span></label><select name="gender" value={newStaff.gender} onChange={handleStaffInputChange} className="w-full px-4 py-3 bg-[#100E0B] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none" required><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select></div>
                    {branches.length > 1 && (
                      <div className="flex flex-col">
                        <label className="text-gray-300 text-xs font-medium mb-2">Branch <span className="text-[#FFC400]">*</span></label>
                        <select name="branch" value={newStaff.branch} onChange={handleStaffInputChange} className="w-full px-4 py-3 bg-[#100E0B] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none" required>
                          <option value="">Select a branch</option>
                          {(() => {
                            console.log('Rendering staff branch dropdown. isLoadingBranches:', isLoadingBranches, 'branches:', branches, 'branches.length:', branches.length);
                            if (isLoadingBranches) return <option value="" disabled>Loading branches...</option>;
                            if (branches.length > 0) return branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>);
                            return <option value="" disabled>No branches available</option>;
                          })()}
                        </select>
                      </div>
                    )}
                    {branches.length === 1 && <input type="hidden" name="branch" value={branches[0].id} />}
                  </div>
                </section>

                {/* Professional Information */}
                <section className="rounded-xl border border-[#3A3022] bg-[#171411] p-5">
                  <div className="flex items-center gap-3 mb-5 pb-3 border-b border-[#3A3022]">
                    <div className="h-9 w-9 rounded-lg bg-[#B88935]/15 flex items-center justify-center"><Award className="h-5 w-5 text-[#FFC400]" /></div>
                    <div><h3 className="text-sm font-semibold text-white">Professional Details</h3><p className="text-xs text-gray-500">Role and weekly working schedule</p></div>
                  </div>
                  <div className="space-y-4">
                    <div className="flex flex-col"><label className="text-gray-300 text-xs font-medium mb-2">Role <span className="text-[#FFC400]">*</span></label><select name="role" value={newStaff.role} onChange={handleStaffInputChange} className="w-full px-4 py-3 bg-[#100E0B] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A]/50 focus:border-[#D5A64A] outline-none" required><option value="">Please select a role</option><option value="Receptionist">Receptionist</option><option value="Admin">Admin</option><option value="Manager">Manager</option></select></div>
                    <div>
                      <div className="flex items-center justify-between mb-2"><label className="text-gray-300 text-xs font-medium">Availability</label><span className="text-[10px] text-gray-500">Select working days</span></div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.entries(newStaff.availability).map(([day, dayValue]) => (
                          <div key={day} className={`rounded-lg border p-3 transition-colors ${dayValue.selected ? 'border-[#D5A64A]/60 bg-[#D5A64A]/10' : 'border-[#3A3022] bg-[#100E0B]'}`}>
                            <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-200"><input type="checkbox" checked={dayValue.selected} onChange={(e) => handleAvailabilityChange(day, 'selected', e.target.checked)} className="h-4 w-4 rounded accent-[#D5A64A]" /><span className="font-medium">{day.charAt(0).toUpperCase() + day.slice(1)}</span>{dayValue.selected && <span className="ml-auto text-[10px] text-[#E6B84A]">Selected</span>}</label>
                            {dayValue.selected && (
                              <div className="mt-3 flex items-center gap-2">
                                <select value={dayValue.startTime} onChange={(e) => handleAvailabilityChange(day, 'startTime', e.target.value)} className="min-w-0 flex-1 px-2 py-2 bg-[#211C16] text-white border border-[#3A3022] rounded-md text-xs focus:border-[#D5A64A] outline-none">{Array.from({ length: 24 }).map((_, i) => <option key={`start-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>{`${i.toString().padStart(2, '0')}:00`}</option>)}</select>
                                <span className="text-[10px] text-gray-500">to</span>
                                <select value={dayValue.endTime} onChange={(e) => handleAvailabilityChange(day, 'endTime', e.target.value)} className="min-w-0 flex-1 px-2 py-2 bg-[#211C16] text-white border border-[#3A3022] rounded-md text-xs focus:border-[#D5A64A] outline-none">{Array.from({ length: 24 }).map((_, i) => <option key={`end-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>{`${i.toString().padStart(2, '0')}:00`}</option>)}</select>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-3">Choose the days staff members are available and set their working hours.</p>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#3A3022] bg-[#171411] flex justify-end space-x-4 shrink-0">
              <button onClick={() => setShowAddStaffModal(false)} className="px-6 py-3 bg-[#171411] border border-[#3A3022] text-gray-300 rounded-lg hover:border-[#D5A64A] hover:text-white hover:bg-[#211C16] transition-all duration-200">Cancel</button>
              <button onClick={handleAddStaff} disabled={isSavingStaff} className={`px-6 py-3 rounded-lg transition-all duration-300 flex items-center justify-center space-x-2 font-medium
                    ${isSavingStaff
                      ? 'bg-gradient-to-r from-[#D5A64A]/70 to-[#B88935]/70 text-white cursor-not-allowed opacity-70'
                      : 'bg-gradient-to-r from-[#D5A64A] to-[#B88935] hover:brightness-110 hover:scale-[1.02] text-white shadow-lg shadow-[#D5A64A]/10'}`}>
                {isSavingStaff ? <><div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black"></div><span>Adding...</span></> : <span>Add Staff</span>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Staff Detail Modal */}
      {showStaffModal && selectedStaff && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#151515] rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-[#3A3022]">
            <div className="p-6 border-b border-[#3A3022]">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="w-20 h-20 bg-[#D5A64A] rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-2xl">{selectedStaff.avatar}</span>
                  </div>
                  <div>
                    <div className="flex items-center space-x-3">
                      <h2 className="text-2xl font-bold text-white">{selectedStaff.name}</h2>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedStaff.status)}`}>
                        {selectedStaff.status}
                      </span>
                    </div>
                    <p className="text-gray-400 mt-1">{selectedStaff.role}</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowStaffModal(false)}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Personal Information
                  </h3>
                  <div className="space-y-4">
                    <div className="flex items-center space-x-3">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-200">{selectedStaff.phone}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Mail className="h-4 w-4 text-gray-400" />
                      <span className="text-white">{selectedStaff.email || 'N/A'}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <MapPin className="h-4 w-4 text-gray-400" />
                      <span className="text-white">Branch: {selectedStaff.branch}</span>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Calendar className="h-4 w-4 text-gray-400" />
                      <span className="text-white">Joined: {selectedStaff.joinDate}</span>
                    </div>
                    {selectedStaff.dateOfBirth && (
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-4 w-4 text-gray-400" />
                        <span className="text-white">Date of Birth: {selectedStaff.dateOfBirth}</span>
                      </div>
                    )}
                    {selectedStaff.gender && (
                      <div className="flex items-center space-x-3">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-white">Gender: {selectedStaff.gender}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Professional Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Award className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Professional Details
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <span className="text-gray-400 text-sm">Role:</span>
                      <p className="text-white font-medium">{selectedStaff.role}</p>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Availability:</span>
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedStaff.availability.split(', ').map((timeSlot: string, index: number) => (
                          <div key={index} className="flex items-center space-x-2 bg-[#171411] px-3 py-2 rounded-lg border border-[#3A3022]">
                            <span className="text-[#D5A64A] font-medium">{timeSlot.split(': ')[0]}</span>
                            <span className="text-gray-400">•</span>
                            <span className="text-white">{timeSlot.split(': ')[1]}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-400 text-sm">Status:</span>
                      <p className="text-white font-medium">{selectedStaff.status}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end space-x-4">
                <button
                  onClick={() => {
                    setShowStaffModal(false);
                    openEditStaffModal(selectedStaff);
                  }}
                  className="px-6 py-3 bg-[#171411] border border-[#3A3022] text-gray-300 rounded-lg hover:border-[#D5A64A] hover:text-white hover:bg-[#211C16] transition-all duration-200"
                >
                  Edit Staff
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {showEditStaffModal && editStaff && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#151515] rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-[#3A3022]">
            <div className="p-6 border-b border-[#3A3022]">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white">Edit Staff Member</h2>
                <button
                  onClick={() => setShowEditStaffModal(false)}
                  className="text-gray-400 hover:text-gray-300 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Personal Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <User className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Personal Information
                  </h3>
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Full Name</label>
                      <input
                        type="text"
                        value={editStaff.name || ''}
                        onChange={(e) => setEditStaff({ ...editStaff, name: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Email Address</label>
                      <input
                        type="email"
                        value={editStaff.email || ''}
                        onChange={(e) => setEditStaff({ ...editStaff, email: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={editStaff.phone || ''}
                        onChange={(e) => {
                          // Only allow numbers and limit to 10 digits
                          const value = e.target.value.replace(/\D/g, '').slice(0, 10);
                          setEditStaff({ ...editStaff, phone: value });
                        }}
                        placeholder="10-digit number"
                        maxLength={10}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      />
                      {editStaff.phone && editStaff.phone.length < 10 && (
                        <span className="text-red-500 text-xs mt-1">Phone number must be 10 digits</span>
                      )}
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Date of Birth</label>
                      <CustomCalendar
                        value={editStaff.dob ? new Date(editStaff.dob).toISOString().split('T')[0] : ''}
                        onChange={(date) => setEditStaff({ ...editStaff, dob: date })}
                        placeholder="Select date of birth"
                      />
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Gender</label>
                      <select
                        value={editStaff.gender || 'Male'}
                        onChange={(e) => setEditStaff({ ...editStaff, gender: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Branch</label>
                      <select
                        value={editStaff.branchId || ''}
                        onChange={(e) => {
                          const selectedBranchId = parseInt(e.target.value);
                          const selectedBranch = branches.find(b => b.id === selectedBranchId);
                          setEditStaff({
                            ...editStaff,
                            branchId: selectedBranchId,
                            branch: selectedBranch ? selectedBranch.name : ''
                          });
                        }}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      >
                        <option value="">Select a branch</option>
                        {branches.map((branch) => (
                          <option key={branch.id} value={branch.id}>{branch.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Professional Information */}
                <div>
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Award className="h-5 w-5 mr-2 text-[#D5A64A]" />
                    Professional Details
                  </h3>
                  <div className="space-y-4">
                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Role</label>
                      <select
                        value={editStaff.role || 'Receptionist'}
                        onChange={(e) => setEditStaff({ ...editStaff, role: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      >
                        <option value="Receptionist">Receptionist</option>
                        <option value="Admin">Admin</option>
                        <option value="Manager">Manager</option>
                      </select>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-3">Availability</label>
                      <div className="bg-[#171411] border border-[#3A3022] rounded-lg p-4">
                        <div className="space-y-3">
                          {editStaff.availabilityObj && Object.entries(editStaff.availabilityObj).map(([day, dayValue]: [string, any]) => (
                            <div key={day} className="flex flex-wrap items-center gap-3">
                              <label className="flex items-center w-[120px] cursor-pointer text-gray-300 hover:text-white">
                                <input
                                  type="checkbox"
                                  checked={dayValue.selected}
                                  onChange={(e) => {
                                    console.log(`Changed ${day} checkbox to ${e.target.checked}`);

                                    // Create a deep clone of the availability object to avoid reference issues
                                    const updatedAvailability = JSON.parse(JSON.stringify(editStaff.availabilityObj));

                                    // Update the selected property for this day
                                    updatedAvailability[day].selected = e.target.checked;

                                    console.log('Updated availability object:', updatedAvailability);
                                    setEditStaff({
                                      ...editStaff,
                                      availabilityObj: updatedAvailability,
                                      availability: formatAvailability(updatedAvailability)
                                    });
                                  }}
                                  className="rounded text-[#D5A64A] h-4 w-4 focus:ring-[#D5A64A] focus:ring-offset-gray-800 mr-2"
                                />
                                {day.charAt(0).toUpperCase() + day.slice(1)}
                              </label>
                              {dayValue.selected && (
                                <div className="flex items-center space-x-2">
                                  <select
                                    value={dayValue.startTime}
                                    onChange={(e) => {
                                      const updatedAvailability = {
                                        ...editStaff.availabilityObj,
                                        [day]: {
                                          ...editStaff.availabilityObj[day as keyof AvailabilityObject],
                                          startTime: e.target.value
                                        }
                                      };
                                      setEditStaff({
                                        ...editStaff,
                                        availabilityObj: updatedAvailability,
                                        availability: formatAvailability(updatedAvailability)
                                      });
                                    }}
                                    className="px-3 py-1.5 bg-[#151515] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent text-sm"
                                  >
                                    {Array.from({ length: 24 }).map((_, i) => (
                                      <option key={`start-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>
                                        {`${i.toString().padStart(2, '0')}:00`}
                                      </option>
                                    ))}
                                  </select>
                                  <span className="text-gray-400">to</span>
                                  <select
                                    value={dayValue.endTime}
                                    onChange={(e) => {
                                      const updatedAvailability = {
                                        ...editStaff.availabilityObj,
                                        [day]: {
                                          ...editStaff.availabilityObj[day as keyof AvailabilityObject],
                                          endTime: e.target.value
                                        }
                                      };
                                      setEditStaff({
                                        ...editStaff,
                                        availabilityObj: updatedAvailability,
                                        availability: formatAvailability(updatedAvailability)
                                      });
                                    }}
                                    className="px-3 py-1.5 bg-[#151515] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent text-sm"
                                  >
                                    {Array.from({ length: 24 }).map((_, i) => (
                                      <option key={`end-${i}`} value={`${i.toString().padStart(2, '0')}:00`}>
                                        {`${i.toString().padStart(2, '0')}:00`}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="mt-3 text-xs text-gray-400">
                          Select days and set working hours for staff availability
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col">
                      <label className="text-gray-400 text-sm mb-1">Status</label>
                      <select
                        value={editStaff.status || 'Active'}
                        onChange={(e) => setEditStaff({ ...editStaff, status: e.target.value })}
                        className="w-full px-4 py-3 bg-[#171411] text-white border border-[#3A3022] rounded-lg focus:ring-2 focus:ring-[#D5A64A] focus:border-transparent"
                      >
                        <option value="Active">Active</option>
                        <option value="OnLeave">On Leave</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end space-x-4">
                <button
                  onClick={() => setShowEditStaffModal(false)}
                  className="px-6 py-3 bg-[#171411] border border-[#3A3022] text-gray-300 rounded-lg hover:border-[#D5A64A] hover:text-white hover:bg-[#211C16] transition-all duration-200"
                  disabled={isSavingStaffEdit}
                >
                  Cancel
                </button>
                <button
                  onClick={handleEditStaff}
                  disabled={isSavingStaffEdit}
                  className={`px-6 py-3 bg-gradient-to-r from-[#D5A64A] to-[#B88935] text-white rounded-lg font-medium transition-all duration-200 flex items-center gap-2 shadow-lg shadow-[#D5A64A]/10 ${isSavingStaffEdit
                      ? 'opacity-70 cursor-not-allowed'
                      : 'hover:brightness-110 hover:scale-[1.02]'
                    }`}
                >
                  {isSavingStaffEdit && (
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-black border-t-transparent"></div>
                  )}
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trainer Schedule Modal */}
      {showScheduleModal && selectedTrainer && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#151515] rounded-lg shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto border border-[#3A3022]">
            <div className="p-6 border-b border-[#3A3022] flex justify-between items-center">
              <h2 className="text-xl font-semibold text-white flex items-center">
                <Calendar className="h-5 w-5 mr-2 text-[#D5A64A]" />
                {selectedTrainer.name}'s Schedule
              </h2>
              <button
                onClick={() => setShowScheduleModal(false)}
                className="text-gray-400 hover:text-white transition-colors duration-200"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              <div className="bg-gradient-to-br from-[#302820] to-[#211C16] p-5 rounded-lg border border-gray-800 shadow-lg mb-6">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-[#D5A64A] rounded-full flex items-center justify-center mr-4">
                    <User className="h-6 w-6 text-white" />
                  </div>
                  <div className="flex-grow">
                    <h3 className="text-lg font-medium text-white">{selectedTrainer.name}</h3>
                    <p className="text-gray-400">{selectedTrainer.specialty}</p>
                  </div>
                  <div className="ml-6">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${selectedTrainer.status === 'Active' ? 'bg-green-900 text-green-300' :
                        (selectedTrainer.status === 'On Leave' || selectedTrainer.status === 'OnLeave') ? 'bg-yellow-900 text-yellow-300' :
                          'bg-red-900 text-red-300'
                      }`}>
                      {selectedTrainer.status === 'OnLeave' ? 'On Leave' : selectedTrainer.status}
                    </span>
                  </div>
                </div>
              </div>

              <h3 className="text-lg font-medium text-white mb-4 flex items-center">
                <Clock className="h-5 w-5 mr-2 text-[#D5A64A]" />
                Weekly Schedule
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
                  const dayLower = day.toLowerCase() as AvailabilityDay;
                  const availability = parseAvailability(selectedTrainer.availability);
                  const isAvailable = availability[dayLower].selected;

                  return (
                    <div key={day} className={`p-4 rounded-lg border ${isAvailable ? 'border-[#3A3022] bg-[#17251f]' : 'border-[#3A3022] bg-[#171411]'}`}>
                      <div className="flex justify-between items-center">
                        <h4 className="font-medium text-white">{day}</h4>
                        {isAvailable ? (
                          <span className="text-[#D5A64A] text-sm flex items-center">
                            <Clock className="h-4 w-4 mr-1" />
                            {availability[dayLower].startTime} - {availability[dayLower].endTime}
                          </span>
                        ) : (
                          <span className="text-gray-500 text-sm">Not Available</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-8 border-t border-[#3A3022] pt-6">
                <h3 className="text-lg font-medium text-white mb-4 flex items-center">
                  <User className="h-5 w-5 mr-2 text-[#D5A64A]" />
                  Contact Information
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center space-x-3 p-3 bg-[#171411] rounded-lg">
                    <Phone className="h-5 w-5 text-[#D5A64A]" />
                    <span className="text-gray-300">{selectedTrainer.phone}</span>
                  </div>
                  <div className="flex items-center space-x-3 p-3 bg-[#171411] rounded-lg">
                    <Mail className="h-5 w-5 text-[#D5A64A]" />
                    <span className="text-gray-300">{selectedTrainer.email || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-end">
                <button
                  onClick={() => setShowScheduleModal(false)}
                  className="px-7 py-2.5 bg-[#171411] border border-[#3A3022] text-[#D1D5DB] font-medium rounded-xl hover:bg-[#211C16] hover:border-[#3A3022] hover:text-white transition-all duration-200 flex items-center justify-center"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Toast notification */}
      <Toast
        message={toastMessage}
        type={toastType}
        isVisible={showToast}
        onClose={() => setShowToast(false)}
      />
    </div>
  );
}

export default Trainers;
