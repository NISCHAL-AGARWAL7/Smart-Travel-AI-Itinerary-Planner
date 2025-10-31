import React, { useState, useMemo } from "react";
import { MapPin, Calendar } from "lucide-react";
import Navbar2 from "../../components/Navbar2";
import axios from "axios";
import Modal from "react-modal";
import { GoogleMap, LoadScript, Marker, InfoWindow } from "@react-google-maps/api";

const GOOGLE_API_KEY = import.meta.env.VITE_APP_GOOGLE_MAPS_API_KEY; // only for photos & maps

const VacationRentals = () => {
  const [city, setCity] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [rentals, setRentals] = useState([]);
  const [selectedRental, setSelectedRental] = useState(null);
  const [center, setCenter] = useState({ lat: 28.6139, lng: 77.209 });
  const [loading, setLoading] = useState(false);

  const mapContainerStyle = useMemo(() => ({ width: "100%", height: "400px", borderRadius: "16px" }), []);

  const fetchRentals = async () => {
    if (!city.trim()) return;
    setLoading(true);
    try {
      const res = await axios.get(import.meta.env.VITE_API_BASE_URL+"/api/vacation-rentals", { params: { city } });
      const fetched = res.data.results || [];
      if (fetched[0]?.geometry?.location) setCenter(fetched[0].geometry.location);
      setRentals(fetched);
    } catch (err) {
      console.error("Error fetching rentals:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full min-h-screen font-sans">
      <Navbar2 />

      {/* Hero Section */}
      <div
        className="relative h-[450px] sm:h-[500px] bg-cover bg-center flex flex-col justify-center items-center"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1600&q=80')" }}
      >
        <div className="absolute inset-0 bg-black/40"></div>
        <div className="relative text-center text-white px-4 w-full max-w-5xl">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold mt-12 mb-6 leading-tight">Find a holiday rental in over all India</h1>

          {/* Search Box */}
          <div className="flex flex-col md:flex-row bg-white rounded-2xl shadow-xl overflow-hidden w-full mx-auto">
            <div className="flex items-center gap-2 px-4 py-3 flex-1 border-b md:border-b-0 md:border-r">
              <MapPin className="text-green-600 flex-shrink-0" size={20} />
              <input type="text" placeholder="Where do you want to go?" className="outline-none w-full text-gray-700 placeholder-gray-500 text-sm md:text-base" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
            
            <button onClick={fetchRentals} className="bg-green-800 hover:bg-green-700 text-white font-semibold px-6 py-3 text-sm md:text-base md:rounded-r-2xl">
              Find holiday rentals
            </button>
          </div>
        </div>
      </div>

      {/* Rentals Map */}
      <div className="px-6 md:px-20 py-10">
        {loading ? (
          <p className="text-center text-gray-600">Searching rentals in {city}...</p>
        ) : rentals.length > 0 ? (
          <>
            <LoadScript googleMapsApiKey={GOOGLE_API_KEY}>
              <GoogleMap mapContainerStyle={mapContainerStyle} center={center} zoom={13}>
                {rentals.map((r, idx) => (
                  <Marker key={idx} position={r.geometry.location} onClick={() => setSelectedRental(r)} />
                ))}
                {selectedRental && (
                  <InfoWindow position={selectedRental.geometry.location} onCloseClick={() => setSelectedRental(null)}>
                    <div>
                      <h3 className="font-semibold">{selectedRental.name}</h3>
                      <p>{selectedRental.vicinity}</p>
                      <p>⭐ {selectedRental.rating || "N/A"}</p>
                      <a href={`https://www.google.com/maps/search/?api=1&query=${selectedRental.geometry.location.lat},${selectedRental.geometry.location.lng}`} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Navigate</a>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </LoadScript>

            {/* Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 mt-10">
              {rentals.map((r, idx) => (
                <div key={idx} className="bg-white rounded-2xl shadow-md overflow-hidden hover:shadow-lg transition cursor-pointer" onClick={() => setSelectedRental(r)}>
                  <img src={r.photos ? `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${r.photos[0].photo_reference}&key=${GOOGLE_API_KEY}` : "https://via.placeholder.com/400x250?text=No+Image"} alt={r.name} className="h-48 w-full object-cover" />
                  <div className="p-4 text-left">
                    <h3 className="text-lg font-semibold">{r.name}</h3>
                    <p className="text-gray-600 text-sm mb-2">{r.vicinity || "Location not available"}</p>
                    <p className="text-yellow-600 font-medium">⭐ {r.rating || "N/A"}</p>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-center text-gray-500 text-lg">Type a city and click "Find holiday rentals" to see results.</p>
        )}
      </div>
      {/* Info Section */} <div className="py-16 bg-white flex flex-col md:flex-row justify-center items-center gap-8 md:gap-16 px-6 md:px-20"> {/* Card 1 */} <div className="max-w-sm w-full text-center shadow-md hover:shadow-xl transition-shadow duration-300 p-6 rounded-2xl border-t-4 border-green-600"> <div className="flex justify-center mb-4"> <div className="bg-green-100 p-3 rounded-full"> <img src="https://cdn-icons-png.flaticon.com/512/2271/2271061.png" alt="home" className="w-10 h-10" /> </div> </div> <p className="text-gray-700 font-medium text-sm md:text-base leading-relaxed"> Enjoy more space and privacy in a sanitised home environment with just your family and friends. </p> </div> {/* Card 2 */} <div className="max-w-sm w-full text-center shadow-md hover:shadow-xl transition-shadow duration-300 p-6 rounded-2xl border-t-4 border-green-600"> <div className="flex justify-center mb-4"> <div className="bg-green-100 p-3 rounded-full"> <img src="https://cdn-icons-png.flaticon.com/512/747/747310.png" alt="review" className="w-10 h-10" /> </div> </div> <p className="text-gray-700 font-medium text-sm md:text-base leading-relaxed"> Read reviews from travellers who’ve stayed there, so you can feel confident before you book. </p> </div> </div>
    </div>
  );
};

export default VacationRentals;
