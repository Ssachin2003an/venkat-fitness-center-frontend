import React, { useState, useEffect, useCallback } from 'react';
import { Search, Filter, ArrowLeft, UserPlus, CreditCard, Calendar, Users, Briefcase, Award, ChevronDown } from 'lucide-react';
import { buildApiUrl, createFetchOptions } from '../utils/apiConfig';

interface Activity {
  id: number;
  type: string;
  description: string;
  createdAt: string;
  createdBy: number;
  createdByName: string;
}

interface ActivitiesProps {
  onBack: () => void;
}

const Activities: React.FC<ActivitiesProps> = ({ onBack }) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [filteredActivities, setFilteredActivities] = useState<Activity[]>([]);
  const [displayedActivities, setDisplayedActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [page, setPage] = useState(1);
  const ITEMS_PER_PAGE = 5;

  // Available activity types for filtering
  const activityTypes = ['ALL', 'MEMBER', 'PAYMENT', 'CLASS', 'STAFF', 'SUBSCRIPTION', 'TRAINER'];

  // Fetch activities from API
  useEffect(() => {
    const fetchActivities = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(buildApiUrl('/api/activities'), createFetchOptions());
        
        if (response.ok) {
          const data = await response.json();
          setActivities(data.activities);
          setFilteredActivities(data.activities);
          // Initialize with first page of activities
          setDisplayedActivities(data.activities.slice(0, ITEMS_PER_PAGE));
        } else {
          const errorData = await response.json();
          setError(errorData.message || 'Failed to load activities');
        }
      } catch (error) {
        console.error('Error fetching activities:', error);
        setError('Failed to load activities. Please check your connection.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchActivities();
  }, []);

  // Filter activities based on search term and filter type
  useEffect(() => {
    let result = activities;
    
    // Apply type filter
    if (filterType !== 'ALL') {
      result = result.filter(activity => activity.type === filterType);
    }
    
    // Apply search filter (case insensitive)
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      result = result.filter(activity => 
        activity.description.toLowerCase().includes(term) || 
        activity.createdByName.toLowerCase().includes(term)
      );
    }
    
    setFilteredActivities(result);
    // Reset pagination when filters change
    setPage(1);
    setDisplayedActivities(result.slice(0, ITEMS_PER_PAGE));
  }, [activities, searchTerm, filterType]);

  // Load more activities
  const loadMoreActivities = useCallback(() => {
    setLoadingMore(true);
    
    // Simulate loading delay for better UX
    setTimeout(() => {
      const nextPage = page + 1;
      const nextItems = filteredActivities.slice(0, nextPage * ITEMS_PER_PAGE);
      
      setDisplayedActivities(nextItems);
      setPage(nextPage);
      setLoadingMore(false);
    }, 500);
  }, [filteredActivities, page, ITEMS_PER_PAGE]);

  // Get color based on activity type
  const getActivityTypeColor = (type: string) => {
    switch (type) {
      case 'MEMBER':
        return 'bg-[#087BEB]';
      case 'SUBSCRIPTION':
        return 'bg-[#087BEB]';
      case 'CLASS':
        return 'bg-[#FF6500]';
      case 'STAFF':
        return 'bg-purple-500';
      case 'PAYMENT':
        return 'bg-cyan-500';
      case 'TRAINER':
        return 'bg-amber-500';
      default:
        return 'bg-gray-500';
    }
  };

  // Get badge text color based on activity type
  const getActivityTypeBgColor = (type: string) => {
    switch (type) {
      case 'MEMBER':
        return 'bg-[#087BEB]/20 text-white';
      case 'SUBSCRIPTION':
        return 'bg-[#087BEB]/20 text-[#60A5FA]';
      case 'CLASS':
        return 'bg-orange-100 text-orange-800';
      case 'STAFF':
        return 'bg-purple-100 text-purple-800';
      case 'PAYMENT':
        return 'bg-cyan-100 text-cyan-800';
      case 'TRAINER':
        return 'bg-amber-100 text-amber-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };
  
  // Get icon based on activity type
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'MEMBER':
        return <UserPlus className="h-5 w-5" />;
      case 'SUBSCRIPTION':
        return <Award className="h-5 w-5" />;
      case 'CLASS':
        return <Calendar className="h-5 w-5" />;
      case 'STAFF':
        return <Briefcase className="h-5 w-5" />;
      case 'PAYMENT':
        return <CreditCard className="h-5 w-5" />;
      case 'TRAINER':
        return <Users className="h-5 w-5" />;
      default:
        return <ArrowLeft className="h-5 w-5" />;
    }
  };

  return (
    <div className="bg-[#080D18] min-h-screen p-4 md:p-6">
      {/* Header section */}
      <div className="mb-8">
        <div className="flex items-center mb-6 min-w-0">
          <button 
            onClick={onBack}
            className="mr-4 p-2 rounded-full hover:bg-gray-800 transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-gray-400" />
          </button>
          <h1 className="text-xl sm:text-2xl font-semibold text-white truncate">Activity Logs</h1>
        </div>
        
        {/* Search and Filter Bar */}
        <div className="flex flex-col md:flex-row gap-4 max-w-4xl mx-auto">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-gray-400" />
            </div>
            <input
              type="text"
              placeholder="Search activities..."
              className="block w-full pl-10 pr-4 py-2 bg-[#111827] text-white border border-gray-700 rounded-lg focus:outline-none focus:border-[#087BEB]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="relative md:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-5 w-5 text-gray-400" />
            </div>
            <select
              className="block w-full pl-10 pr-4 py-2 bg-[#111827] text-white border border-gray-700 rounded-lg focus:outline-none focus:border-[#087BEB] appearance-none"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              {activityTypes.map(type => (
                <option key={type} value={type}>
                  {type === 'ALL' ? 'All Types' : type.charAt(0) + type.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Activities Timeline */}
      <div className="max-w-5xl mx-auto relative">
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#087BEB]"></div>
          </div>
        ) : error ? (
          <div className="bg-red-900/50 border border-red-500 text-red-200 px-4 py-3 rounded-lg">
            <p>{error}</p>
          </div>
        ) : displayedActivities.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-400">No activities found matching your criteria.</p>
          </div>
        ) : (
          <>
            {/* Timeline center line */}
            <div className="absolute left-1/2 transform -translate-x-1/2 h-full w-1 bg-gray-700 md:block hidden"></div>
            
            <div className="space-y-6">
              {displayedActivities.map((activity, index) => {
                const isEven = index % 2 === 0;
                const formattedDate = new Date(activity.createdAt).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                });
                
                return (
                  <div 
                    key={activity.id} 
                    className={`flex items-center ${isEven ? 'md:flex-row' : 'md:flex-row-reverse'} flex-col`}
                  >
                    {/* Mobile timeline dot (always visible) */}
                    <div className="md:hidden flex-shrink-0 w-4 h-4 rounded-full mb-2 relative left-0">
                      <div className={`w-4 h-4 rounded-full ${getActivityTypeColor(activity.type)}`}></div>
                    </div>
                    
                    {/* Activity Card */}
                    <div 
                      className={`${isEven ? 'md:mr-8 md:pr-8' : 'md:ml-8 md:pl-8'} w-full md:w-1/2 mb-6 md:mb-0`}
                    >
                      <div 
                        className="bg-[#111827] p-4 sm:p-5 rounded-xl border border-gray-700/80 shadow-md 
                                  hover:shadow-lg hover:scale-[1.02] transition-all duration-200"
                      >
                        <div className="text-xs text-gray-400 mb-2">{formattedDate}</div>
                        
                        <div className="flex flex-wrap gap-2 justify-between items-start mb-3">
                          <div className="font-medium text-white">{activity.description}</div>
                          <div className={`ml-3 px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap ${getActivityTypeBgColor(activity.type)}`}>
                            {activity.type}
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap gap-2 justify-between items-center">
                          <div className="text-xs text-gray-400">By: {activity.createdByName}</div>
                          <div className="flex items-center">
                            <div className={`p-1 rounded ${getActivityTypeColor(activity.type)} text-white`}>
                              {getActivityIcon(activity.type)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Timeline dot */}
                    <div className="hidden md:block flex-shrink-0 w-6 h-6 bg-[#111827] rounded-full border-2 border-gray-700 z-10">
                      <div className={`w-full h-full rounded-full ${getActivityTypeColor(activity.type)}`}></div>
                    </div>
                    
                    {/* Empty space for the other side */}
                    <div className="hidden md:block w-1/2"></div>
                  </div>
                );
              })}
            </div>
            
            {/* Load more button */}
            {displayedActivities.length < filteredActivities.length && (
              <div className="mt-10 flex justify-center relative z-20">
                <div className="bg-black px-4 py-2 relative z-10">
                  <button
                    onClick={loadMoreActivities}
                    disabled={loadingMore}
                    className="px-6 py-3 bg-[#087BEB] hover:bg-[#0665C5] text-white font-medium rounded-lg
                            transition-all duration-200 flex items-center space-x-2 focus:outline-none focus:ring-2 
                            focus:ring-[#044E9A] disabled:opacity-70 disabled:cursor-not-allowed shadow-md"
                  >
                    {loadingMore ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-black"></div>
                        <span>Loading...</span>
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-5 w-5" />
                        <span>Load More</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Activities;
