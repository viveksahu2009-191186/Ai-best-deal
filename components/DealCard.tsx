
import React from 'react';
import { Deal } from '../types';

interface DealCardProps {
  deal: Deal;
}

export const DealCard: React.FC<DealCardProps> = ({ deal }) => {
  const getConfidenceColor = (level: string) => {
    switch (level) {
      case 'High': return 'bg-green-100 text-green-800';
      case 'Medium': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow duration-300">
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${getConfidenceColor(deal.confidence)}`}>
            {deal.confidence} Confidence
          </span>
          <span className="text-gray-400 text-sm">
            <i className="fas fa-store mr-1"></i> {deal.retailer}
          </span>
        </div>
        
        <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2">
          {deal.itemName}
        </h3>
        
        <div className="flex items-baseline mb-4">
          <span className="text-3xl font-extrabold text-indigo-600">
            {deal.price}
          </span>
          <span className="ml-1 text-sm text-gray-500 font-medium">
            {deal.currency}
          </span>
        </div>

        <p className="text-gray-600 text-sm mb-6 line-clamp-3">
          {deal.description}
        </p>

        <a 
          href={deal.link} 
          target="_blank" 
          rel="noopener noreferrer"
          className="block w-full text-center bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg transition-colors duration-200"
        >
          View Deal <i className="fas fa-external-link-alt ml-2 text-xs"></i>
        </a>
      </div>
    </div>
  );
};
