import React, { useEffect, useState, useMemo } from "react";
import Navbar2 from "../../components/Navbar2";
import { Search, Users, Key, ArrowDown, Star } from "lucide-react";
import axios from "axios";
import Modal from "react-modal";
import { GoogleMap, LoadScript, Marker, InfoWindow } from "@react-google-maps/api";

const GOOGLE_API_KEY = import.meta.env.VITE_APP_GOOGLE_MAPS_API_KEY; // your Google API key
const BACKEND_URL = import.meta.env.VITE_API_BASE_URL+"/api/hotels"; // your backend proxy

const Hotels = () => {
  const images = [
    "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1600&q=80",
  ];

  const [current, setCurrent] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    rating: "",
    distance: 3000,
    priceLevel: "",
  });

  const [selectedHotel, setSelectedHotel] = useState(null);
  const [center, setCenter] = useState({ lat: 28.6139, lng: 77.209 });

  // Auto slide hero section
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [images.length]);

  // Fetch nearby hotels
  const fetchHotels = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);

    try {
      // Step 1: Get location coordinates (geocoding)
      const geoRes = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json`,
        { params: { address: searchQuery, key: GOOGLE_API_KEY } }
      );

      const location = geoRes.data.results[0]?.geometry?.location;
      if (!location) throw new Error("Location not found");

      setCenter(location);

      // Step 2: Fetch hotels from backend (avoiding CORS)
      const res = await axios.get(`${BACKEND_URL}/nearby`, {
        params: {
          lat: location.lat,
          lng: location.lng,
          radius: filters.distance,
        },
      });

      let fetchedHotels = res.data.results || [];

      // Apply rating and price filters
      if (filters.rating) {
        fetchedHotels = fetchedHotels.filter(
          (h) => h.rating && h.rating >= filters.rating
        );
      }
      if (filters.priceLevel) {
        fetchedHotels = fetchedHotels.filter(
          (h) => h.price_level === parseInt(filters.priceLevel)
        );
      }

      // Filter only those with valid geometry
      fetchedHotels = fetchedHotels.filter(
        (h) => h.geometry && h.geometry.location
      );

      setHotels(fetchedHotels);
    } catch (error) {
      console.error("Error fetching hotels:", error);
    } finally {
      setLoading(false);
    }
  };

  const mapContainerStyle = useMemo(
    () => ({
      width: "100%",
      height: "500px",
      borderRadius: "16px",
    }),
    []
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar2 />

      {/* Hero Section */}
      <div className="relative h-[80vh] w-full overflow-hidden">
        {images.map((img, index) => (
          <div
            key={index}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              index === current ? "opacity-100" : "opacity-0"
            }`}
            style={{
              backgroundImage: `url(${img})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          ></div>
        ))}
        <div className="absolute inset-0 bg-black/40"></div>

        {/* Hero Content */}
        <div className="relative z-10 flex flex-col items-center justify-center h-full text-white text-center px-6">
          <h1 className="text-4xl md:text-5xl font-bold mb-8">
            Find hotels travellers love
          </h1>

          {/* Search Bar */}
          <div className="flex items-center bg-white rounded-full shadow-lg w-[90%] md:w-[60%] mx-auto p-3">
            <Search className="text-gray-500 ml-3" />
            <input
              type="text"
              placeholder="Enter a city or destination"
              className="flex-1 px-4 py-2 rounded-full text-gray-700 focus:outline-none"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchHotels()}
            />
            <button
              onClick={fetchHotels}
              className="bg-green-600 text-white px-5 py-2 rounded-full hover:bg-green-700 transition"
            >
              Search
            </button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 py-6 px-6 md:px-16 flex flex-wrap justify-center gap-6 items-center">
        <select
          className="px-4 py-2 rounded-md border"
          value={filters.rating}
          onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
        >
          <option value="">All Ratings</option>
          <option value="4">4⭐ and above</option>
          <option value="3">3⭐ and above</option>
        </select>

        <select
          className="px-4 py-2 rounded-md border"
          value={filters.priceLevel}
          onChange={(e) =>
            setFilters({ ...filters, priceLevel: e.target.value })
          }
        >
          <option value="">All Prices</option>
          <option value="1">Budget</option>
          <option value="2">Mid-range</option>
          <option value="3">Luxury</option>
        </select>

        <select
          className="px-4 py-2 rounded-md border"
          value={filters.distance}
          onChange={(e) =>
            setFilters({ ...filters, distance: parseInt(e.target.value) })
          }
        >
          <option value="1000">1 km</option>
          <option value="3000">3 km</option>
          <option value="5000">5 km</option>
          <option value="10000">10 km</option>
        </select>

        <button
          onClick={fetchHotels}
          className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition"
        >
          Apply Filters
        </button>
      </div>

      {/* Results Section */}
      <div className="bg-gray-50 py-10 px-6 md:px-16">
        {loading ? (
          <p className="text-center text-lg text-gray-600">
            Searching hotels near {searchQuery}...
          </p>
        ) : hotels.length > 0 ? (
          <>
            <h2 className="text-2xl font-bold text-center mb-10">
              Nearby Hotels in {searchQuery}
            </h2>

            {/* Map Section */}
            <LoadScript googleMapsApiKey={GOOGLE_API_KEY}>
              <GoogleMap
                mapContainerStyle={mapContainerStyle}
                center={center}
                zoom={13}
              >
                {hotels.map(
                  (hotel, index) =>
                    hotel.geometry?.location && (
                      <Marker
                        key={index}
                        position={{
                          lat: hotel.geometry.location.lat,
                          lng: hotel.geometry.location.lng,
                        }}
                        onClick={() => setSelectedHotel(hotel)}
                      />
                    )
                )}

                {selectedHotel && (
                  <InfoWindow
                    position={{
                      lat: selectedHotel.geometry.location.lat,
                      lng: selectedHotel.geometry.location.lng,
                    }}
                    onCloseClick={() => setSelectedHotel(null)}
                  >
                    <div>
                      <h3 className="font-semibold">{selectedHotel.name}</h3>
                      <p>{selectedHotel.vicinity}</p>
                      <p>⭐ {selectedHotel.rating || "N/A"}</p>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </LoadScript>

            {/* Hotel Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 mt-10">
              {hotels.map((hotel, index) => (
                <div
                  key={index}
                  className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition cursor-pointer"
                  onClick={() => setSelectedHotel(hotel)}
                >
                  <img
                    src={
                      hotel.photos
                        ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${hotel.photos[0].photo_reference}&key=${GOOGLE_API_KEY}`
                        : "https://via.placeholder.com/400x250?text=No+Image"
                    }
                    alt={hotel.name}
                    className="h-48 w-full object-cover"
                  />
                  <div className="p-4 text-left">
                    <h3 className="text-lg font-semibold">{hotel.name}</h3>
                    <p className="text-gray-600 text-sm mb-2">
                      {hotel.vicinity || "Location not available"}
                    </p>
                    <p className="text-yellow-600 font-medium flex items-center">
                      <Star className="h-4 w-4 mr-1" /> {hotel.rating || "N/A"}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-center text-gray-500 text-lg">
            Type a city name and apply filters to find nearby hotels.
          </p>
        )}
      </div>

      {/* Modal for Hotel Details */}
      <Modal
  isOpen={!!selectedHotel}
  onRequestClose={() => setSelectedHotel(null)}
  contentLabel="Hotel Details"
  className="bg-white rounded-xl shadow-2xl max-w-lg mx-auto mt-24 p-6 outline-none"
  overlayClassName="fixed inset-0 bg-black/50 flex items-start justify-center z-50"
>
  {selectedHotel && (
    <>
      <h2 className="text-2xl font-bold mb-2">{selectedHotel.name}</h2>
      <p className="text-gray-600 mb-2">{selectedHotel.vicinity}</p>
      <p className="text-yellow-600 mb-4">⭐ {selectedHotel.rating}</p>
      <img
        src={
          selectedHotel.photos
            ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=500&photoreference=${selectedHotel.photos[0].photo_reference}&key=${GOOGLE_API_KEY}`
            : "https://via.placeholder.com/400x250?text=No+Image"
        }
        alt={selectedHotel.name}
        className="rounded-lg mb-4"
      />

      <div className="flex justify-between gap-4">
        <button
          onClick={() => setSelectedHotel(null)}
          className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition"
        >
          Close
        </button>

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${selectedHotel.geometry.location.lat},${selectedHotel.geometry.location.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition"
        >
          Navigate
        </a>
      </div>
    </>
  )}
</Modal>

      {/* Info Section */} <div className="bg-white py-16 px-6 md:px-16 text-center grid grid-cols-1 md:grid-cols-3 gap-10"> {/* Card 1 */} <div className="flex flex-col items-center space-y-3"> <Users size={40} className="text-green-600" /> <h2 className="text-lg font-semibold">Backed by travellers</h2> <p className="text-gray-600 max-w-xs"> Book confidently thanks to reviews from travellers who have been there. </p> </div> {/* Card 2 */} <div className="flex flex-col items-center space-y-3"> <Key size={40} className="text-green-600" /> <h2 className="text-lg font-semibold">Stays for every style</h2> <p className="text-gray-600 max-w-xs"> Choose from more than two million hotels with filters to find your perfect fit. </p> </div> {/* Card 3 */} <div className="flex flex-col items-center space-y-3"> <ArrowDown size={40} className="text-green-600" /> <h2 className="text-lg font-semibold">Best rates around</h2> <p className="text-gray-600 max-w-xs"> Compare prices from 200+ booking sites to book with the best deal. </p> </div> </div>
    </div>
  );
};

export default Hotels;
