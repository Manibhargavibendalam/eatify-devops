import React, { useState } from 'react'
import TopBar from '../components/TopBar'
import ItemsDisplay from '../components/ItemsDisplay'
import Chains from '../components/Chains'
import FirmCollection from '../components/FirmCollection'
import SearchResults from '../components/SearchResults'
import PromoBanner from '../components/PromoBanner'

const LandingPage = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleItemClick = (itemName) => {
    setSearchQuery(itemName);
  };

  const handleClearSearch = () => {
    setSearchQuery('');
  };

  return (
    <div>
      <TopBar searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
      <div className="landingsection">
        {searchQuery.trim() ? (
          <SearchResults searchQuery={searchQuery} onClearSearch={handleClearSearch} />
        ) : (
          <>
            <ItemsDisplay onItemClick={handleItemClick} />
            <PromoBanner />
            <Chains />
            <FirmCollection />
          </>
        )}
      </div>
    </div>
  )
}

export default LandingPage
