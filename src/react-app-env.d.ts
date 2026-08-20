/// <reference types="react-scripts" />

interface Window {
	fantasyDraftAPI?: {
		fetchMarketRankings: () => Promise<string>;
	};
}
