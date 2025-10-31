import React, { useState, useEffect } from "react";
import Navbar2 from "../../components/Navbar2";
import { motion } from "framer-motion";
import MapWithRoute from "../../components/MapWithRoute";
import { useNavigate } from "react-router-dom";

import {
  getTrips,
  deleteTrips,
  editTrips,
  createTrips,
  addItineraryItem,
  deleteItineraryItem,
  aiGeneratedItinerary,
  getWeatherForecast,
} from "../../api/tripApi";
import { toast } from "react-toastify";

const Trips = () => {
  const navigate = useNavigate();

  // --------------------- State ---------------------
  const [showForm, setShowForm] = useState(false);
  const [tripData, setTripData] = useState({
    title: "",
    destination: "",
    days: "",
    budget: "",
    preferences: [],
  });
  const [itineraryItems, setItineraryItems] = useState([
    { dayNumber: "", activityDescription: "", estimatedCost: "", location: "" },
  ]);
  const [trips, setTrips] = useState([]);
  const [showTrips, setShowTrips] = useState(false);
  const [editingTripId, setEditingTripId] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const [currentLocation, setCurrentLocation] = useState(null);

  const [weatherData, setWeatherData] = useState([]);
  const [weatherCity, setWeatherCity] = useState("");
  const [loadingWeather, setLoadingWeather] = useState(false);

  // --------------------- Geolocation ---------------------
  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setCurrentLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      (err) => setCurrentLocation({ lat: 28.6139, lng: 77.2090 }) // Delhi fallback
    );
  }, []);

  // --------------------- Fetch Weather ---------------------
  useEffect(() => {
    const fetchWeather = async () => {
      if (!tripData.destination) return;
      setLoadingWeather(true);
      try {
        const res = await getWeatherForecast(tripData.destination);
        setWeatherData(res.data || []);
        setWeatherCity(tripData.destination);
      } catch (err) {
        console.error("Weather fetch error:", err);
        setWeatherData([]);
      } finally {
        setLoadingWeather(false);
      }
    };
    fetchWeather();
  }, [tripData.destination]);

  // --------------------- Handlers ---------------------
  const handleViewMembers = (tripId) => {
    localStorage.setItem("tripId", tripId);
    toast.info("Trip selected!");
    navigate("/tripMembers");
  };

  const handleChange = (e) =>
    setTripData({ ...tripData, [e.target.name]: e.target.value });

  const handlePreferenceToggle = (pref) => {
    setTripData((prev) => ({
      ...prev,
      preferences: prev.preferences.includes(pref)
        ? prev.preferences.filter((p) => p !== pref)
        : [...prev.preferences, pref],
    }));
  };

  const handleGenerateItinerary = async () => {
    if (!tripData.title || !tripData.destination || !tripData.days) {
      toast.error("Please fill Title, Destination, and Days before generating AI itinerary!");
      return;
    }

    setIsGenerating(true);
    try {
      const savedUser = JSON.parse(localStorage.getItem("user"));
      if (!savedUser) {
        toast.error("User not found!");
        return;
      }

      let tripId = editingTripId;

      // Create trip if not exists
      if (!tripId) {
        const tripPayload = {
          title: tripData.title,
          destination: tripData.destination,
          days: parseInt(tripData.days),
          budget: parseFloat(tripData.budget || 0),
          preferences: tripData.preferences.join(", "),
        };
        const tripResponse = await createTrips(savedUser.id, tripPayload);
        tripId = tripResponse.data.id;
        setEditingTripId(tripId);
        toast.success("Trip created before AI itinerary!");
      }

      // AI itinerary payload
      const payload = {
        tripId,
        destination: tripData.destination,
        days: parseInt(tripData.days),
        budget: parseFloat(tripData.budget || 0),
        preferences: tripData.preferences.join(", "),
      };

      const result = await aiGeneratedItinerary(payload);

      if (result && result.items && result.items.length > 0) {
        const existing = itineraryItems.map((i) =>
          i.activityDescription?.trim().toLowerCase()
        );
        const newItems = result.items.filter(
          (item) => !existing.includes(item.activityDescription.trim().toLowerCase())
        );

        if (newItems.length === 0) {
          toast.info("Itinerary already exists, no new items added!");
          return;
        }

        const savedItems = [];
        for (const item of newItems) {
          const itemPayload = {
            dayNumber: item.dayNumber,
            activityDescription: item.activityDescription,
            estimatedCost: item.estimatedCost,
            location: item.location || "",
          };
          const savedItem = await addItineraryItem(tripId, itemPayload);
          savedItems.push({ ...itemPayload, id: savedItem.data.id });
        }

        setItineraryItems((prev) => [...prev, ...savedItems]);
        toast.success("AI-generated itinerary added!");
      } else {
        toast.info("No AI itinerary returned.");
      }
    } catch (err) {
      console.error("AI Itinerary Error:", err.response?.data || err.message);
      toast.error("Failed to generate itinerary!");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleItineraryChange = (index, e) => {
    const { name, value } = e.target;
    const updated = [...itineraryItems];
    updated[index][name] = value;
    setItineraryItems(updated);
  };

  const handleAddItinerary = () =>
    setItineraryItems([
      ...itineraryItems,
      { dayNumber: "", activityDescription: "", estimatedCost: "", location: "" },
    ]);

  const handleRemoveItinerary = async (index, itemId) => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("user"));
      if (itemId && savedUser) {
        await deleteItineraryItem(itemId, editingTripId);
        toast.info("Itinerary item deleted!");
      }
      setItineraryItems(itineraryItems.filter((_, i) => i !== index));
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete itinerary item!");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const savedUser = JSON.parse(localStorage.getItem("user"));
      if (!savedUser) return;

      const tripPayload = {
        title: tripData.title,
        destination: tripData.destination,
        days: parseInt(tripData.days),
        budget: parseFloat(tripData.budget),
        preferences: tripData.preferences.join(", "),
      };

      let tripResponse;
      if (editingTripId) {
        tripResponse = await editTrips(editingTripId, savedUser.id, tripPayload);
        toast.info("Trip updated successfully!");
      } else {
        tripResponse = await createTrips(savedUser.id, tripPayload);
        toast.success("Trip created successfully!");
      }

      const tripId = tripResponse.data.id;

      // Save itinerary
      for (const item of itineraryItems) {
        const payload = {
          dayNumber: parseInt(item.dayNumber),
          activityDescription: item.activityDescription,
          estimatedCost: parseFloat(item.estimatedCost || 0),
          location: item.location,
        };
        await addItineraryItem(tripId, payload);
      }

      // Reset form
      setTripData({ title: "", destination: "", days: "", budget: "", preferences: [] });
      setItineraryItems([{ dayNumber: "", activityDescription: "", estimatedCost: "", location: "" }]);
      setShowForm(false);
      setEditingTripId(null);
      handleGetTrips();
    } catch (error) {
      console.error(error);
      toast.error("Something went wrong!");
    }
  };

  const handleGetTrips = async () => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("user"));
      if (!savedUser) return;
      const response = await getTrips(savedUser.id);
      setTrips(response.data);
      setShowTrips(true);
    } catch (error) {
      console.error(error);
      toast.error("Failed to fetch trips!");
    }
  };

  const handleDeleteTrip = async (tripId) => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("user"));
      if (!savedUser) return;
      await deleteTrips(tripId, savedUser.id);
      toast.info("Trip deleted successfully!");
      setTrips(trips.filter((trip) => trip.id !== tripId));
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete trip!");
    }
  };

  const handleEditTrip = (trip) => {
    setTripData({
      title: trip.title,
      destination: trip.destination,
      days: trip.days,
      budget: trip.budget,
      preferences: trip.preferences ? trip.preferences.split(", ") : [],
    });
    setItineraryItems(
      trip.itineraryItems && trip.itineraryItems.length > 0
        ? trip.itineraryItems.map((item) => ({
            id: item.id,
            dayNumber: item.dayNumber ?? "",
            activityDescription: item.activityDescription ?? "",
            estimatedCost: item.estimatedCost ?? "",
            location: item.location ?? "",
          }))
        : [{ dayNumber: "", activityDescription: "", estimatedCost: "", location: "" }]
    );
    setEditingTripId(trip.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --------------------- Render ---------------------
  return (
    <div className="min-h-screen font-sans text-gray-900 relative overflow-hidden bg-gradient-to-b from-blue-200 to-white">
      <Navbar2 />

      {/* Hero Section */}
      <div className="flex flex-col mt-20 justify-center items-center text-center h-[400px] px-4 space-y-4 relative z-10">
        <motion.h1
          className="text-5xl font-bold text-purple-700 mb-2"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          AI-Powered Trip Planner ✈️
        </motion.h1>
        <motion.p
          className="text-gray-700 text-lg mb-6 max-w-xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          Plan your perfect journey and add daily itineraries — powered by AI!
        </motion.p>
        <div className="flex flex-col sm:flex-row gap-4 z-10">
          <motion.button
            onClick={() => setShowForm(true)}
            whileHover={{ scale: 1.05 }}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-full shadow-lg"
          >
            {editingTripId ? "Edit Trip" : "Start Planning"}
          </motion.button>
          <motion.button
            onClick={handleGetTrips}
            whileHover={{ scale: 1.05 }}
            className="px-8 py-3 bg-purple-600 hover:bg-purple-700 text-white font-semibold rounded-full shadow-lg"
          >
            Get Your Trips
          </motion.button>
        </div>
      </div>

      {/* Trip Form */}
      {showForm && (
        <motion.div
          className="relative z-50 max-w-3xl mx-auto mt-4 mb-20 bg-white/80 backdrop-blur-md p-8 rounded-3xl shadow-2xl border border-purple-200"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-3xl font-bold text-center text-purple-700 mb-8">
            {editingTripId ? "Edit Your Trip" : "Build Your Personalized Trip"}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-6 text-gray-800">
            {/* Trip Details Inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <input
                type="text"
                name="title"
                value={tripData.title}
                onChange={handleChange}
                placeholder="Trip Title"
                className="p-3 rounded-xl border border-purple-300"
                required
              />
              <input
                type="text"
                name="destination"
                value={tripData.destination}
                onChange={handleChange}
                placeholder="Destination"
                className="p-3 rounded-xl border border-purple-300"
                required
              />
              <input
                type="number"
                name="days"
                value={tripData.days}
                onChange={handleChange}
                placeholder="Days"
                className="p-3 rounded-xl border border-purple-300"
                required
              />
              <input
                type="number"
                name="budget"
                value={tripData.budget}
                onChange={handleChange}
                placeholder="Budget (₹)"
                className="p-3 rounded-xl border border-purple-300"
                required
              />
            </div>

            {/* Preferences */}
            <div>
              <h3 className="font-semibold text-lg text-purple-700 mb-3">Preferences</h3>
              <div className="flex flex-wrap gap-3">
                {["Adventure", "Food", "Relax", "Culture", "Nature", "Shopping"].map(
                  (pref) => (
                    <button
                      type="button"
                      key={pref}
                      onClick={() => handlePreferenceToggle(pref)}
                      className={`px-4 py-2 rounded-full border text-sm font-medium ${
                        tripData.preferences.includes(pref)
                          ? "bg-purple-600 text-white border-purple-700"
                          : "bg-white border-purple-300 text-purple-700 hover:bg-purple-100"
                      }`}
                    >
                      {pref}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* AI Itinerary Button */}
            <div className="flex justify-center mb-4">
              <button
                type="button"
                onClick={handleGenerateItinerary}
                disabled={isGenerating}
                className={`px-6 py-2 rounded-full font-medium text-white ${
                  isGenerating ? "bg-gray-400" : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {isGenerating ? "Generating..." : "Build Itinerary with AI"}
              </button>
            </div>

            {/* Itinerary Section */}
            <div>
              <h3 className="font-semibold text-lg text-purple-700 mb-4">
                Itinerary (Day-wise Plan)
              </h3>
              {itineraryItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-3 bg-purple-50 p-4 rounded-xl border border-purple-200 relative"
                >
                  <input
                    type="number"
                    name="dayNumber"
                    value={item.dayNumber ?? ""}
                    onChange={(e) => handleItineraryChange(index, e)}
                    placeholder="Day"
                    className="p-2 rounded-lg border border-purple-300"
                    required
                  />
                  <input
                    type="text"
                    name="activityDescription"
                    value={item.activityDescription ?? ""}
                    onChange={(e) => handleItineraryChange(index, e)}
                    placeholder="Activity"
                    className="p-2 rounded-lg border border-purple-300"
                    required
                  />
                  <input
                    type="number"
                    name="estimatedCost"
                    value={item.estimatedCost ?? ""}
                    onChange={(e) => handleItineraryChange(index, e)}
                    placeholder="Cost"
                    className="p-2 rounded-lg border border-purple-300"
                  />
                  <input
                    type="text"
                    name="location"
                    value={item.location ?? ""}
                    onChange={(e) => handleItineraryChange(index, e)}
                    placeholder="Location"
                    className="p-2 rounded-lg border border-purple-300"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveItinerary(index, item.id)}
                    className="text-red-600 text-sm col-span-1 md:col-span-4 text-right underline mt-2"
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddItinerary}
                className="px-6 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-full font-medium"
              >
                + Add Another Day
              </button>
            </div>

            {/* Weather Forecast */}
            {tripData.destination && (
              <div className="mt-8 bg-blue-50/60 p-5 rounded-2xl border border-blue-200">
                <h3 className="text-xl font-semibold text-blue-700 mb-4">
                  🌤️ 5-Day Weather Forecast for {weatherCity}
                </h3>
                {loadingWeather ? (
                  <p className="text-gray-600">Loading weather...</p>
                ) : weatherData.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
                    {weatherData.map((day, idx) => (
                      <div
                        key={idx}
                        className="bg-white p-3 rounded-xl shadow-md text-center"
                      >
                        <p className="font-semibold text-sm mb-1">{day.split("→")[0]}</p>
                        <p className="text-blue-600 text-sm mb-1">{day.split("→")[1]}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">Weather data not available</p>
                )}
              </div>
            )}

            {/* Submit */}
            <div className="flex justify-center">
              <button
                type="submit"
                className="mt-6 px-10 py-3 bg-purple-700 hover:bg-purple-800 text-white font-semibold rounded-full shadow-lg transition-all"
              >
                {editingTripId ? "Update Trip" : "Create Trip"}
              </button>
            </div>
          </form>
        </motion.div>
      )}

      {/* Trips List */}
      {showTrips && (
        <div className="max-w-6xl mx-auto mt-16 px-4 pb-20">
          <h2 className="text-4xl font-bold text-purple-800 mb-10 text-center">
            ✈️ Your Planned Trips
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
            {trips.map((trip) => (
              <motion.div
                key={trip.id}
                whileHover={{ scale: 1.02 }}
                className="bg-white rounded-3xl overflow-hidden shadow-lg border border-purple-100 hover:shadow-2xl transition-all group relative"
              >
                <div className="p-6">
                  <h4 className="text-xl font-semibold text-purple-700 mb-1">{trip.title}</h4>
                  <p className="text-gray-600 mb-2 text-sm">
                    <span className="font-semibold">Days:</span> {trip.days} &nbsp; | &nbsp;
                    <span className="font-semibold">Budget:</span> ₹{trip.budget}
                  </p>
                  {trip.preferences && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {trip.preferences.split(",").map((pref, i) => (
                        <span
                          key={i}
                          className="text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full border border-purple-200"
                        >
                          {pref.trim()}
                        </span>
                      ))}
                    </div>
                  )}

                  {trip.itineraryItems && trip.itineraryItems.length > 0 && (
                    <div className="bg-purple-50/60 rounded-2xl p-3 border border-purple-200">
                      <h5 className="text-md font-semibold text-purple-700 mb-2">Itinerary Overview:</h5>
                      <div className="space-y-3 max-h-52 overflow-y-auto scrollbar-thin scrollbar-thumb-purple-300 pr-2">
                        {trip.itineraryItems.map((item) => (
                          <details
                            key={item.id}
                            className="bg-white rounded-lg border border-purple-200 overflow-hidden"
                          >
                            <summary className="cursor-pointer px-3 py-2 text-sm text-purple-700 font-medium hover:bg-purple-100 transition-all">
                              Day {item.dayNumber}: {item.activityDescription}
                            </summary>
                            <div className="p-3 bg-white text-sm text-gray-700 border-t border-purple-100">
                              {item.location && <div className="mb-2 text-gray-600">📍 <span className="font-medium">{item.location}</span></div>}
                              {item.estimatedCost && <div className="text-gray-500 text-sm">💰 Estimated Cost: ₹{item.estimatedCost}</div>}
                              {currentLocation && item.location && (
                                <div className="mt-3">
                                  <MapWithRoute origin={currentLocation} destinationAddress={item.location} />
                                </div>
                              )}
                            </div>
                          </details>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex justify-between items-center mt-5 gap-2">
                    <button
                      onClick={() => handleEditTrip(trip)}
                      className="px-4 py-2 text-sm font-semibold rounded-full text-purple-700 border border-purple-300 hover:bg-purple-100 transition-all"
                    >
                      Edit ✏️
                    </button>

                    <button
                      onClick={() => handleViewMembers(trip.id)}
                      className="px-4 py-2 text-sm font-semibold rounded-full text-blue-700 border border-blue-300 hover:bg-blue-50 transition-all"
                    >
                      Members 👥
                    </button>

                    <button
                      onClick={() => handleDeleteTrip(trip.id)}
                      className="px-4 py-2 text-sm font-semibold rounded-full text-red-600 border border-red-300 hover:bg-red-50 transition-all"
                    >
                      Delete 🗑️
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Trips;

