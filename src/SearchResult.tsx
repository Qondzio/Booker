import './styles/searchresult.css';
import NoImage from './assets/no-image.png';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useEffect, useState } from 'react';

type Business = {
    id: string;
    name: string;
    address: string;
    city: string;
    logo_url: string | null;
};

function SearchResult() {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const searchTerm = searchParams.get('q') || '';

    const [businesses, setBusinesses] = useState<Business[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        async function searchBusinesses() {
            if (!searchTerm.trim()) {
                setBusinesses([]);
                setLoading(false);
                return;
            }

            setLoading(true);
            setError('');

            try {
                const req = await fetch(
                    `/api/business/search?q=${encodeURIComponent(searchTerm)}`
                );

                const data = await req.json();

                if (!req.ok) {
                    setError(data.message || 'Could not search for businesses.');
                    return;
                }

                setBusinesses(data.businesses);
            } catch {
                setError('Something went wrong while searching.');
            } finally {
                setLoading(false);
            }
        }

        searchBusinesses();
    }, [searchTerm]);

    return (
    <>
        <div className="search-container">
            <h2>Search results for: {searchTerm}</h2>

            {!loading && (
                <>
                    {error ? (
                        <p>{error}</p>
                    ) : businesses.length === 0 ? (
                        <p>No businesses found.</p>
                    ) : (
                        businesses.map(business => (
                            <div
                                className="search-result"
                                key={business.id}
                                onClick={() => navigate(`/business/${business.id}`)}
                            >
                                <img
                                    src={business.logo_url || NoImage}
                                    alt="business-logo"
                                />

                                <span>
                                    <h3>{business.name}</h3>
                                    <p>{business.address}, {business.city}</p>
                                </span>
                            </div>
                        ))
                    )}
                </>
            )}
        </div>
    </>
);
}

export default SearchResult;