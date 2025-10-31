import React, { useEffect, useState, useMemo } from "react";
import Navbar2 from "../../components/Navbar2";
import { Search, Star } from "lucide-react";
import axios from "axios";
import Modal from "react-modal";
import { GoogleMap, LoadScript, Marker, InfoWindow } from "@react-google-maps/api";

const GOOGLE_API_KEY = import.meta.env.VITE_APP_GOOGLE_MAPS_API_KEY; // map photos only

const Restaurants = () => {
  const images = [
    "https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1541544741938-0af808871cc0?auto=format&fit=crop&w=1600&q=80",
    "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1600&q=80",
  ];

  const [current, setCurrent] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ rating: "", distance: 3000, priceLevel: "" });
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [center, setCenter] = useState({ lat: 28.6139, lng: 77.209 }); // default Delhi

  useEffect(() => {
    const timer = setInterval(() => setCurrent((prev) => (prev + 1) % images.length), 5000);
    return () => clearInterval(timer);
  }, [images.length]);

  const fetchRestaurants = async () => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    try {
      const res = await axios.get(import.meta.env.VITE_API_BASE_URL+"/api/restaurants", {
        params: { city: searchQuery, radius: filters.distance },
      });

      let fetched = res.data.results || [];
      if (filters.rating) fetched = fetched.filter((r) => r.rating && r.rating >= filters.rating);
      if (filters.priceLevel) fetched = fetched.filter((r) => r.price_level === parseInt(filters.priceLevel));

      if (fetched[0]?.geometry?.location) setCenter(fetched[0].geometry.location);

      setRestaurants(fetched);
    } catch (err) {
      console.error("Error fetching restaurants:", err);
    } finally {
      setLoading(false);
    }
  };

  const mapContainerStyle = useMemo(() => ({ width: "100%", height: "500px", borderRadius: "16px" }), []);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar2 />

      {/* Hero */}
      <div className="relative h-[80vh] w-full overflow-hidden">
        {images.map((img, idx) => (
          <div key={idx} className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${idx === current ? "opacity-100" : "opacity-0"}`} style={{ backgroundImage: `url(${img})`, backgroundSize: "cover", backgroundPosition: "center" }}></div>
        ))}
        <div className="absolute inset-0 bg-black/40"></div>

        <div className="relative z-10 flex flex-col items-center justify-center h-full text-white text-center px-6">
          <h1 className="text-4xl md:text-5xl font-bold mb-8">Find Restaurants to Eat Food</h1>
          <div className="flex items-center bg-white rounded-full shadow-lg w-[90%] md:w-[60%] mx-auto p-3">
            <Search className="text-gray-500 ml-3" />
            <input type="text" placeholder="Enter city" className="flex-1 px-4 py-2 rounded-full text-gray-700 focus:outline-none" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && fetchRestaurants()} />
            <button onClick={fetchRestaurants} className="bg-green-600 text-white px-5 py-2 rounded-full hover:bg-green-700 transition">Search</button>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-50 py-6 px-6 md:px-16 flex flex-wrap justify-center gap-6 items-center">
        <select className="px-4 py-2 rounded-md border" value={filters.rating} onChange={(e) => setFilters({ ...filters, rating: e.target.value })}>
          <option value="">All Ratings</option>
          <option value="4">4⭐ and above</option>
          <option value="3">3⭐ and above</option>
        </select>
        <select className="px-4 py-2 rounded-md border" value={filters.priceLevel} onChange={(e) => setFilters({ ...filters, priceLevel: e.target.value })}>
          <option value="">All Prices</option>
          <option value="1">Budget</option>
          <option value="2">Mid-range</option>
          <option value="3">Luxury</option>
        </select>
        <select className="px-4 py-2 rounded-md border" value={filters.distance} onChange={(e) => setFilters({ ...filters, distance: parseInt(e.target.value) })}>
          <option value="1000">1 km</option>
          <option value="3000">3 km</option>
          <option value="5000">5 km</option>
          <option value="10000">10 km</option>
        </select>
        <button onClick={fetchRestaurants} className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition">Apply Filters</button>
      </div>

      {/* Results */}
      <div className="bg-gray-50 py-10 px-6 md:px-16">
        {loading ? (
          <p className="text-center text-lg text-gray-600">Searching restaurants near {searchQuery}...</p>
        ) : restaurants.length > 0 ? (
          <>
            <h2 className="text-2xl font-bold text-center mb-10">Nearby Restaurants in {searchQuery}</h2>
            <LoadScript googleMapsApiKey={GOOGLE_API_KEY}>
              <GoogleMap mapContainerStyle={mapContainerStyle} center={center} zoom={13}>
                {restaurants.map((r, idx) => <Marker key={idx} position={r.geometry.location} onClick={() => setSelectedRestaurant(r)} />)}
                {selectedRestaurant && <InfoWindow position={selectedRestaurant.geometry.location} onCloseClick={() => setSelectedRestaurant(null)}>
                  <div>
                    <h3 className="font-semibold">{selectedRestaurant.name}</h3>
                    <p>{selectedRestaurant.vicinity}</p>
                    <p>⭐ {selectedRestaurant.rating || "N/A"}</p>
                  </div>
                </InfoWindow>}
              </GoogleMap>
            </LoadScript>

            {/* Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 mt-10">
              {restaurants.map((r, idx) => (
                <div key={idx} className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition cursor-pointer" onClick={() => setSelectedRestaurant(r)}>
                  <img src={r.photos ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${r.photos[0].photo_reference}&key=${GOOGLE_API_KEY}` : "https://via.placeholder.com/400x250?text=No+Image"} alt={r.name} className="h-48 w-full object-cover" />
                  <div className="p-4 text-left">
                    <h3 className="text-lg font-semibold">{r.name}</h3>
                    <p className="text-gray-600 text-sm mb-2">{r.vicinity || "Location not available"}</p>
                    <p className="text-yellow-600 font-medium flex items-center"><Star className="h-4 w-4 mr-1" /> {r.rating || "N/A"}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-center text-gray-500 text-lg">Type a city name and apply filters to find nearby restaurants.</p>
        )}
      </div>

      {/* Modal */}
      <Modal isOpen={!!selectedRestaurant} onRequestClose={() => setSelectedRestaurant(null)} contentLabel="Restaurant Details" className="bg-white rounded-xl shadow-2xl max-w-lg mx-auto mt-24 p-6 outline-none" overlayClassName="fixed inset-0 bg-black/50 flex items-start justify-center z-50">
        {selectedRestaurant && (
          <>
            <h2 className="text-2xl font-bold mb-2">{selectedRestaurant.name}</h2>
            <p className="text-gray-600 mb-2">{selectedRestaurant.vicinity}</p>
            <p className="text-yellow-600 mb-4">⭐ {selectedRestaurant.rating}</p>
            <img src={selectedRestaurant.photos ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=500&photoreference=${selectedRestaurant.photos[0].photo_reference}&key=${GOOGLE_API_KEY}` : "https://via.placeholder.com/400x250?text=No+Image"} alt={selectedRestaurant.name} className="rounded-lg mb-4" />
            <div className="flex justify-between gap-4">
              <button onClick={() => setSelectedRestaurant(null)} className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition">Close</button>
              <a href={`https://www.google.com/maps/search/?api=1&query=${selectedRestaurant.geometry.location.lat},${selectedRestaurant.geometry.location.lng}`} target="_blank" rel="noopener noreferrer" className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition">Navigate</a>
            </div>
          </>
        )}
      </Modal>
    </div>
  );
};

export default Restaurants;
