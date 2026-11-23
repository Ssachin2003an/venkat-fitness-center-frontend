import React, { useState, useEffect, useRef } from 'react';
import { setupLiveMemberUpdates } from '../utils/apiConfig';

interface Member {
  id: number;
  fullName: string;
  email: string;
  phoneNumber: string;
  // Add other member properties as needed
}

interface MembersListProps {
  branchId?: number;
}

const MembersList: React.FC<MembersListProps> = ({ branchId }) => {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [hasNewData, setHasNewData] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const stopUpdatesRef = useRef<(() => void) | null>(null);
  
  useEffect(() => {
    // Reset states when branchId changes
    setLoading(true);
    setMembers([]);
    setError(null);
    setHasNewData(false);
    
    // Clean up previous updates if any
    if (stopUpdatesRef.current) {
      stopUpdatesRef.current();
    }
    
    try {
      // Handle initial load of members
      const handleInitialLoad = (data: Member[]) => {
        setMembers(data);
        setLoading(false);
      };
      
      // Handle updates in the background
      const handleNewData = (_updateData: { fullList: Member[], updates: Member[] }) => {
        // Store the full updated list in a ref to avoid unnecessary re-renders
        // We'll only show a notification that new data is available
        setHasNewData(true);
      };
      
      // Start the live updates
      const { stopUpdates } = setupLiveMemberUpdates(branchId, handleInitialLoad, handleNewData);
      
      // Store the cleanup function
      stopUpdatesRef.current = stopUpdates;
    } catch (err) {
      setError(`Failed to load members: ${err instanceof Error ? err.message : String(err)}`);
      setLoading(false);
    }
    
    // Clean up on component unmount
    return () => {
      if (stopUpdatesRef.current) {
        stopUpdatesRef.current();
      }
    };
  }, [branchId]);
  
  // Function to show new data when user clicks the update notification
  const showLatestData = () => {
    // Fetch latest data without polling
    setupLiveMemberUpdates(
      branchId, 
      (latestData) => {
        setMembers(latestData);
        setHasNewData(false);
      },
      () => {} // No-op for updates since we just want the initial fetch
    );
  };
  
  if (loading) {
    return <div>Loading members...</div>;
  }
  
  if (error) {
    return <div className="error-message">{error}</div>;
  }
  
  return (
    <div className="members-list">
      {hasNewData && (
        <div className="new-data-notification">
          <button onClick={showLatestData}>
            New member data available. Click to update.
          </button>
        </div>
      )}
      
      <h2>Members List</h2>
      
      <div className="members-table">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map(member => (
              <tr key={member.id}>
                <td>{member.fullName}</td>
                <td>{member.email}</td>
                <td>{member.phoneNumber}</td>
                <td>
                  <button>View</button>
                  <button>Edit</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      {members.length === 0 && (
        <div className="no-data">No members found</div>
      )}
    </div>
  );
};

export default MembersList;
