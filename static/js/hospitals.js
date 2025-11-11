// Hospital data structure
const hospitals = {
    "Chennai": [
        {
            name: "Apollo Hospitals",
            address: "21 Greams Lane, Off Greams Road, Chennai - 600006",
            phone: "+91 44 2829 3333",
            email: "info@apollohospitals.com",
            specialty: "Multi-Specialty Hospital",
            image: "https://via.placeholder.com/300x150?text=Apollo+Hospitals",
            location: { lat: 13.0604, lng: 80.2496 }
        },
        {
            name: "Fortis Malar Hospital",
            address: "No. 52, 1st Main Road, Gandhi Nagar, Adyar, Chennai - 600020",
            phone: "+91 44 4200 2288",
            email: "info@fortismalar.com",
            specialty: "Multi-Specialty Hospital",
            image: "https://via.placeholder.com/300x150?text=Fortis+Malar",
            location: { lat: 13.0068, lng: 80.2567 }
        }
    ],
    "Coimbatore": [
        {
            name: "PSG Hospitals",
            address: "Peelamedu, Coimbatore - 641004",
            phone: "+91 422 2570170",
            email: "info@psghospitals.com",
            specialty: "Multi-Specialty Hospital",
            image: "https://via.placeholder.com/300x150?text=PSG+Hospitals",
            location: { lat: 11.0168, lng: 76.9558 }
        }
    ],
    "Madurai": [
        {
            name: "Apollo Speciality Hospitals",
            address: "210, Church Road, Anna Nagar, Madurai - 625020",
            phone: "+91 452 258 1212",
            email: "info@apollomadurai.com",
            specialty: "Multi-Specialty Hospital",
            image: "https://via.placeholder.com/300x150?text=Apollo+Madurai",
            location: { lat: 9.9252, lng: 78.1198 }
        }
    ]
    // Add more hospitals for other districts as needed
};

// Global variables
let map;
let markers = [];
let placesService;
let infoWindow;

// Initialize the map and hospital functionality
function initMap() {
    // Default to Chennai coordinates
    const defaultLocation = { lat: 13.0827, lng: 80.2707 };
    
    // Create the map
    map = new google.maps.Map(document.getElementById("map"), {
        center: defaultLocation,
        zoom: 12,
        mapTypeId: "roadmap",
        styles: [
            {
                featureType: "poi",
                elementType: "labels",
                stylers: [{ visibility: "off" }]
            }
        ]
    });

    // Initialize services
    placesService = new google.maps.places.PlacesService(map);
    infoWindow = new google.maps.InfoWindow();
    
    // Initialize autocomplete for search
    initAutocomplete();
    
    // Add click listener for map
    map.addListener("click", () => {
        infoWindow.close();
    });
    
    // Add map type controls
    setupMapTypeControls();
}

// Update hospital info based on selected district
function updateHospitalInfo() {
    const selectedDistrict = document.getElementById('districtSelect').value;
    const hospitalList = document.getElementById('hospitalList');
    
    // Clear previous results
    hospitalList.innerHTML = '';
    clearMarkers();
    
    if (!selectedDistrict) {
        return;
    }
    
    const hospitalsInDistrict = hospitals[selectedDistrict];
    
    if (hospitalsInDistrict && hospitalsInDistrict.length > 0) {
        // Create hospital cards
        hospitalsInDistrict.forEach((hospital, index) => {
            const template = document.getElementById('hospitalTemplate');
            const clone = template.content.cloneNode(true);
            
            // Fill in hospital details
            clone.querySelector('#hospitalName').textContent = hospital.name;
            clone.querySelector('#hospitalAddress').textContent = hospital.address;
            clone.querySelector('#hospitalPhone').textContent = hospital.phone;
            clone.querySelector('#hospitalEmail').textContent = hospital.email;
            clone.querySelector('#hospitalSpecialty').textContent = hospital.specialty;
            clone.querySelector('#hospitalImg').src = hospital.image;
            clone.querySelector('#hospitalImg').alt = hospital.name;
            
            // Add click handler for view on map button
            const viewButton = clone.querySelector('.view-on-map');
            viewButton.dataset.index = index;
            
            hospitalList.appendChild(clone);
        });
        
        // Fit map to show all hospitals in the district
        const bounds = new google.maps.LatLngBounds();
        hospitalsInDistrict.forEach(hospital => {
            bounds.extend(hospital.location);
        });
        map.fitBounds(bounds);
        
        // Show the first hospital on the map
        showHospitalOnMap(hospitalsInDistrict[0], 0);
    } else {
        hospitalList.innerHTML = '<p>No hospitals found in the selected district.</p>';
    }
}

// Show a specific hospital on the map
function showHospitalOnMap(hospital, index) {
    // Clear previous markers
    clearMarkers();
    
    // Add marker for the selected hospital
    const marker = new google.maps.Marker({
        position: hospital.location,
        map: map,
        title: hospital.name,
        animation: google.maps.Animation.DROP
    });
    
    markers.push(marker);
    
    // Center the map on the selected hospital
    map.panTo(hospital.location);
    map.setZoom(15);
    
    // Show info window
    const content = `
        <div class="info-window">
            <h3>${hospital.name}</h3>
            <p>${hospital.address}</p>
            <p><i class="fas fa-phone"></i> ${hospital.phone}</p>
            <p><i class="fas fa-envelope"></i> ${hospital.email}</p>
            <p><i class="fas fa-stethoscope"></i> ${hospital.specialty}</p>
        </div>
    `;
    
    infoWindow.setContent(content);
    infoWindow.open(map, marker);
    
    // Highlight the selected hospital card
    const cards = document.querySelectorAll('.hospital-card');
    cards.forEach((card, i) => {
        if (i === index) {
            card.style.border = '2px solid #007bff';
            card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            card.style.border = '1px solid #e9ecef';
        }
    });
}

// Clear all markers from the map
function clearMarkers() {
    console.log('Clearing markers...');
    try {
        if (window.markers && window.markers.length > 0) {
            window.markers.forEach(marker => {
                if (marker && marker.setMap) {
                    marker.setMap(null);
                }
            });
            window.markers = [];
            console.log('Markers cleared');
        }
    } catch (error) {
        console.error('Error clearing markers:', error);
    }
}

// Initialize autocomplete for search
function initAutocomplete() {
    const input = document.getElementById("search-input");
    const searchButton = document.getElementById("search-button");
    
    const autocomplete = new google.maps.places.Autocomplete(input, {
        fields: ["place_id", "name", "formatted_address", "geometry"],
        types: ["establishment", "geocode"]
    });
    
    // When a place is selected from the dropdown
    autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place.geometry || !place.geometry.location) {
            console.log("No details available for input: '" + place.name + "'");
            return;
        }
        
        // Clear previous markers
        clearMarkers();
        
        // Pan to the selected place
        if (place.geometry.viewport) {
            map.fitBounds(place.geometry.viewport);
        } else {
            map.setCenter(place.geometry.location);
            map.setZoom(17);
        }
        
        // Add a marker for the selected place
        const marker = new google.maps.Marker({
            position: place.geometry.location,
            map: map,
            title: place.name
        });
        
        markers.push(marker);
        
        // Show place details
        showPlaceDetails(place.place_id, marker);
    });
    
    // Handle search button click
    searchButton.addEventListener("click", () => {
        const query = input.value.trim();
        if (query) {
            searchPlaces(query);
        }
    });
    
    // Handle Enter key in search input
    input.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            const query = input.value.trim();
            if (query) {
                searchPlaces(query);
            }
        }
    });
}

// Search for places
function searchPlaces(query) {
    const request = {
        query: query,
        fields: ["name", "formatted_address", "geometry", "place_id"],
        location: map.getCenter(),
        radius: 50000 // 50km radius
    };
    
    placesService.textSearch(request, (results, status) => {
        const resultsContainer = document.getElementById("search-results");
        resultsContainer.innerHTML = "";
        
        if (status === google.maps.places.PlacesServiceStatus.OK) {
            results.forEach(place => {
                const placeElement = document.createElement("div");
                placeElement.className = "place-item";
                placeElement.innerHTML = `
                    <h3>${place.name}</h3>
                    <p>${place.formatted_address || 'Address not available'}</p>
                `;
                
                placeElement.addEventListener("click", () => {
                    // Clear previous markers
                    clearMarkers();
                    
                    // Pan to the selected place
                    map.panTo(place.geometry.location);
                    map.setZoom(17);
                    
                    // Add a marker for the selected place
                    const marker = new google.maps.Marker({
                        position: place.geometry.location,
                        map: map,
                        title: place.name
                    });
                    
                    markers.push(marker);
                    
                    // Show place details
                    showPlaceDetails(place.place_id, marker);
                });
                
                resultsContainer.appendChild(placeElement);
            });
        } else {
            resultsContainer.innerHTML = "<p>No results found.</p>";
        }
    });
}

// Show place details in info window
function showPlaceDetails(placeId, marker) {
    const request = {
        placeId: placeId,
        fields: ["name", "formatted_address", "formatted_phone_number", "website", "rating", "user_ratings_total"]
    };
    
    placesService.getDetails(request, (place, status) => {
        if (status === google.maps.places.PlacesServiceStatus.OK) {
            let content = `
                <div class="info-window">
                    <h3>${place.name}</h3>
                    <p>${place.formatted_address || 'Address not available'}</p>
            `;
            
            if (place.formatted_phone_number) {
                content += `<p><i class="fas fa-phone"></i> ${place.formatted_phone_number}</p>`;
            }
            
            if (place.website) {
                content += `<p><i class="fas fa-globe"></i> <a href="${place.website}" target="_blank">${place.website}</a></p>`;
            }
            
            if (place.rating) {
                const rating = place.rating.toFixed(1);
                const ratingsCount = place.user_ratings_total ? ` (${place.user_ratings_total} reviews)` : '';
                content += `<p><i class="fas fa-star"></i> ${rating}/5${ratingsCount}</p>`;
            }
            
            content += '</div>';
            
            infoWindow.setContent(content);
            infoWindow.open(map, marker || markers[0]);
        }
    });
}

// Set up map type controls
function setupMapTypeControls() {
    const buttons = document.querySelectorAll(".map-type-btn");
    
    buttons.forEach(button => {
        button.addEventListener("click", () => {
            // Remove active class from all buttons
            buttons.forEach(btn => btn.classList.remove("active"));
            
            // Add active class to clicked button
            button.classList.add("active");
            
            // Set map type
            map.setMapTypeId(button.dataset.type);
        });
    });
}

// Initialize the map when the window loads
window.initMap = initMap;
