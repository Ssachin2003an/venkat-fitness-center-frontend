
import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  ArrowLeft,
  UserPlus,
  CreditCard,
  Calendar,
  Users,
  Briefcase,
  Award,
  ChevronDown,
} from 'lucide-react';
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

  const activityTypes = [
    'ALL',
    'MEMBER',
    'PAYMENT',
    'CLASS',
    'STAFF',
    'SUBSCRIPTION',
    'TRAINER',
  ];

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response = await fetch(
          buildApiUrl('/api/activities'),
          createFetchOptions()
        );

        if (response.ok) {
          const data = await response.json();
          setActivities(data.activities);
          setFilteredActivities(data.activities);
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

  useEffect(() => {
    let result = activities;

    if (filterType !== 'ALL') {
      result = result.filter(activity => activity.type === filterType);
    }

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();

      result = result.filter(
        activity =>
          activity.description.toLowerCase().includes(term) ||
          activity.createdByName.toLowerCase().includes(term)
      );
    }

    setFilteredActivities(result);
    setPage(1);
    setDisplayedActivities(result.slice(0, ITEMS_PER_PAGE));
  }, [activities, searchTerm, filterType]);

  const loadMoreActivities = useCallback(() => {
    setLoadingMore(true);

    setTimeout(() => {
      const nextPage = page + 1;
      const nextItems = filteredActivities.slice(
        0,
        nextPage * ITEMS_PER_PAGE
      );

      setDisplayedActivities(nextItems);
      setPage(nextPage);
      setLoadingMore(false);
    }, 500);
  }, [filteredActivities, page]);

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

  const getActivityTypeColor = () => {
    return 'bg-[#FFC400]';
  };

  const getActivityTypeBgColor = () => {
    return 'bg-[#FFC400]/10 text-[#FFC400] border border-[#FFC400]/25';
  };

  return (
    <div className="min-h-screen bg-[#080808] p-4 md:p-6 text-white">

      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center mb-6 min-w-0">
          <button
            onClick={onBack}
            className="mr-4 p-2.5 rounded-xl bg-[#181818] border border-[#353535]
                       hover:border-[#FFC400]/50 hover:bg-[#FFC400]/10
                       transition-all duration-200"
          >
            <ArrowLeft className="h-5 w-5 text-[#FFC400]" />
          </button>

          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.25em] text-[#FFC400] mb-1">
              Venkat Fitness Center
            </p>
            <h1 className="text-xl sm:text-2xl font-bold text-white truncate">
              Activity Logs
            </h1>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="flex flex-col md:flex-row gap-4 max-w-4xl mx-auto">

          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-[#858585]" />
            </div>

            <input
              type="text"
              placeholder="Search activities..."
              className="block w-full pl-10 pr-4 py-3 bg-[#101010] text-white
                         border border-[#353535] rounded-xl
                         placeholder:text-[#777] focus:outline-none
                         focus:border-[#FFC400] focus:ring-1
                         focus:ring-[#FFC400]/30 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="relative md:w-64">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Filter className="h-5 w-5 text-[#FFC400]" />
            </div>

            <select
              className="block w-full pl-10 pr-10 py-3 bg-[#101010] text-white
                         border border-[#353535] rounded-xl appearance-none
                         focus:outline-none focus:border-[#FFC400]
                         focus:ring-1 focus:ring-[#FFC400]/30 transition-all"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              {activityTypes.map(type => (
                <option key={type} value={type} className="bg-[#181818]">
                  {type === 'ALL'
                    ? 'All Types'
                    : type.charAt(0) + type.slice(1).toLowerCase()}
                </option>
              ))}
            </select>

            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#858585] pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Activity Timeline */}
      <div className="max-w-5xl mx-auto relative">

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-2 border-[#353535] border-t-[#FFC400]" />
          </div>
        ) : error ? (
          <div className="bg-red-950/30 border border-red-500/30 text-red-300 px-4 py-4 rounded-xl">
            <p>{error}</p>
          </div>
        ) : displayedActivities.length === 0 ? (
          <div className="text-center py-16 bg-[#141414] border border-[#353535] rounded-2xl">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#FFC400]/10 flex items-center justify-center">
              <Search className="h-6 w-6 text-[#FFC400]" />
            </div>
            <p className="text-white font-medium">
              No activities found
            </p>
            <p className="text-sm text-[#858585] mt-2">
              Try changing your search or filter criteria.
            </p>
          </div>
        ) : (
          <>
            {/* Timeline center line */}
            <div className="absolute left-1/2 -translate-x-1/2 h-full w-px bg-gradient-to-b from-[#FFC400]/60 via-[#353535] to-transparent md:block hidden" />

            <div className="space-y-6">
              {displayedActivities.map((activity, index) => {
                const isEven = index % 2 === 0;

                const formattedDate = new Date(
                  activity.createdAt
                ).toLocaleDateString('en-IN', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                });

                return (
                  <div
                    key={activity.id}
                    className={`flex items-center ${
                      isEven ? 'md:flex-row' : 'md:flex-row-reverse'
                    } flex-col`}
                  >
                    {/* Mobile Timeline Dot */}
                    <div className="md:hidden flex-shrink-0 w-4 h-4 rounded-full mb-2 relative">
                      <div className={`w-4 h-4 rounded-full ${getActivityTypeColor()} shadow-[0_0_12px_rgba(255,196,0,0.45)]`} />
                    </div>

                    {/* Activity Card */}
                    <div
                      className={`${
                        isEven ? 'md:mr-8 md:pr-8' : 'md:ml-8 md:pl-8'
                      } w-full md:w-1/2 mb-6 md:mb-0`}
                    >
                      <div
                        className="relative overflow-hidden bg-[#181818] p-4 sm:p-5
                                   rounded-2xl border border-[#353535]
                                   shadow-lg hover:border-[#FFC400]/40
                                   hover:shadow-[0_8px_30px_rgba(0,0,0,0.35)]
                                   hover:-translate-y-1 transition-all duration-200"
                      >
                        {/* Gold top accent */}
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-[#FFC400]/70 to-transparent" />

                        <div className="text-xs text-[#858585] mb-3 flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-[#FFC400]" />
                          {formattedDate}
                        </div>

                        <div className="flex flex-wrap gap-2 justify-between items-start mb-4">
                          <div className="font-semibold text-white leading-relaxed">
                            {activity.description}
                          </div>

                          <div
                            className={`ml-3 px-3 py-1 rounded-full text-[10px]
                                        uppercase tracking-wider font-bold
                                        whitespace-nowrap ${getActivityTypeBgColor()}`}
                          >
                            {activity.type}
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2 justify-between items-center pt-3 border-t border-[#353535]">
                          <div className="text-xs text-[#858585]">
                            By: <span className="text-[#D6D0C5]">{activity.createdByName}</span>
                          </div>

                          <div className="flex items-center">
                            <div className="p-2 rounded-lg bg-[#FFC400]/10 text-[#FFC400] border border-[#FFC400]/20">
                              {getActivityIcon(activity.type)}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Desktop Timeline Dot */}
                    <div className="hidden md:flex flex-shrink-0 w-6 h-6 bg-[#181818] rounded-full border-2 border-[#FFC400]/60 z-10 items-center justify-center shadow-[0_0_12px_rgba(255,196,0,0.15)]">
                      <div className={`w-2.5 h-2.5 rounded-full ${getActivityTypeColor()}`} />
                    </div>

                    {/* Empty Space */}
                    <div className="hidden md:block w-1/2" />
                  </div>
                );
              })}
            </div>

            {/* Load More */}
            {displayedActivities.length < filteredActivities.length && (
              <div className="mt-10 flex justify-center relative z-20">
                <div className="bg-[#080808] px-4 py-2 relative z-10">
                  <button
                    onClick={loadMoreActivities}
                    disabled={loadingMore}
                    className="px-6 py-3 bg-gradient-to-r from-[#FFD43B] to-[#E6A800]
                               hover:from-[#FFE078] hover:to-[#F0B900]
                               text-black font-bold rounded-xl
                               transition-all duration-200 flex items-center
                               space-x-2 focus:outline-none
                               focus:ring-2 focus:ring-[#FFC400]/50
                               disabled:opacity-70 disabled:cursor-not-allowed
                               shadow-[0_4px_18px_rgba(255,196,0,0.15)]"
                  >
                    {loadingMore ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-black/20 border-t-black" />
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
