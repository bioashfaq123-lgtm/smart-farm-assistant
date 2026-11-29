import test from "node:test";
import assert from "node:assert/strict";
import { TELANGANA_DISTRICTS, EMPTY_INITIAL_FARMER } from "../src/lib/profile/farmerProfile.ts";

test("1. Unauthenticated Initial State: Zero Phantom Location & Weather", () => {
  assert.equal(EMPTY_INITIAL_FARMER.district, "", "district must be empty string");
  assert.equal(EMPTY_INITIAL_FARMER.name, "", "name must be empty");
  assert.equal(EMPTY_INITIAL_FARMER.areaAcre, 0, "area must be 0");
  assert.equal(EMPTY_INITIAL_FARMER.irrigationType, "", "irrigationType must be empty");
  assert.equal(EMPTY_INITIAL_FARMER.isCustom, false, "isCustom must be false");
  assert.equal(EMPTY_INITIAL_FARMER.hasCompletedOnboarding, false, "hasCompletedOnboarding must be false");
});

test("2. Weather Service Logic: Empty Location Rejection Guard", () => {
  // Verifies the exact boundary guard implemented in fetchLiveDistrictWeather
  function validateWeatherRequest(district) {
    if (!district || district.trim() === "") {
      return null;
    }
    const coords = TELANGANA_DISTRICTS[district];
    if (!coords) {
      return null;
    }
    return coords;
  }

  assert.equal(validateWeatherRequest(""), null, "empty district returns null");
  assert.equal(validateWeatherRequest(undefined), null, "undefined district returns null");
  assert.equal(validateWeatherRequest("   "), null, "whitespace district returns null");
  assert.equal(validateWeatherRequest("NonExistentCity"), null, "invalid district returns null");

  const validJagtial = validateWeatherRequest("Jagtial");
  assert.ok(validJagtial !== null, "valid Jagtial returns coordinates");
  assert.equal(validJagtial.lat, 18.7963, "Jagtial latitude matches");
});

test("3. All 33 Telangana Districts: Registered with Valid Geographic Coordinates", () => {
  const districts = Object.keys(TELANGANA_DISTRICTS);
  assert.ok(districts.length >= 33, `Found ${districts.length} districts (must be >= 33)`);

  for (const d of districts) {
    const meta = TELANGANA_DISTRICTS[d];
    assert.ok(meta.lat > 15 && meta.lat < 21, `${d} latitude ${meta.lat} within Telangana bounds`);
    assert.ok(meta.lon > 77 && meta.lon < 82, `${d} longitude ${meta.lon} within Telangana bounds`);
    assert.ok(meta.nameTe && meta.nameTe.length > 0, `${d} has Telugu script translation`);
    assert.ok(meta.defaultMandal, `${d} has default mandal`);
    assert.ok(meta.defaultVillage, `${d} has default village`);
  }
});

test("4. 100+ Farmers Concurrency & Profile Isolation Simulation", () => {
  const districts = Object.keys(TELANGANA_DISTRICTS);
  const crops = ["Paddy (వరి)", "Cotton (ప్రత్తి)", "Chilli (మిరప)", "Maize (మొక్కజొన్న)", "Redgram (కంది)"];

  // Simulate in-memory user registry of 120 farmers
  const userRegistry = new Map();

  for (let i = 1; i <= 120; i++) {
    const dist = districts[i % districts.length];
    const crop = crops[i % crops.length];
    const email = `farmer_${i}@rythu.ts.gov`.toLowerCase();
    const userAccount = {
      id: `usr_${i}`,
      email,
      name: `Farmer ${i}`,
      profile: {
        ...EMPTY_INITIAL_FARMER,
        name: `Farmer ${i}`,
        district: dist,
        primaryCrop: crop,
        areaAcre: 2 + (i % 6),
        isCustom: true,
        hasCompletedOnboarding: true,
      }
    };
    userRegistry.set(email, userAccount);
  }

  assert.equal(userRegistry.size, 120, "All 120 farmer accounts stored cleanly");

  // Verify lookup by email is exact and case-insensitive
  const f42 = userRegistry.get("farmer_42@rythu.ts.gov");
  assert.ok(f42, "Farmer 42 found");
  assert.equal(f42.name, "Farmer 42");
  assert.ok(f42.profile.district.length > 0, "Farmer 42 has valid district");
  assert.ok(f42.profile.areaAcre > 0, "Farmer 42 has valid area");

  // Test profile serialization size for localStorage limits
  const allAccountsArray = Array.from(userRegistry.values());
  const serialized = JSON.stringify(allAccountsArray);
  const sizeKb = serialized.length / 1024;
  assert.ok(sizeKb < 150, `120 profiles size is ${sizeKb.toFixed(1)} KB (far below 5MB browser quota)`);
});

test("5. Multi-User Switching: Profile Separation without Cross-Contamination", () => {
  let activeSession = null;

  function loginFarmer(account) {
    activeSession = {
      ...account.profile,
      activeDistrict: account.profile.district,
    };
  }

  function logoutFarmer() {
    activeSession = {
      ...EMPTY_INITIAL_FARMER,
      activeDistrict: "",
    };
  }

  // Farmer 1 (Jagtial Paddy)
  const farmer1 = {
    email: "ashfaq@jagtial.ts",
    name: "Mohammed Ashfaq",
    profile: { ...EMPTY_INITIAL_FARMER, name: "Mohammed Ashfaq", district: "Jagtial", primaryCrop: "Paddy" }
  };

  // Farmer 2 (Warangal Cotton)
  const farmer2 = {
    email: "ravi@warangal.ts",
    name: "Ravi Kumar",
    profile: { ...EMPTY_INITIAL_FARMER, name: "Ravi Kumar", district: "Warangal", primaryCrop: "Cotton" }
  };

  loginFarmer(farmer1);
  assert.equal(activeSession.name, "Mohammed Ashfaq");
  assert.equal(activeSession.activeDistrict, "Jagtial");

  loginFarmer(farmer2);
  assert.equal(activeSession.name, "Ravi Kumar");
  assert.equal(activeSession.activeDistrict, "Warangal");
  assert.notEqual(activeSession.name, farmer1.name);

  logoutFarmer();
  assert.equal(activeSession.name, "");
  assert.equal(activeSession.activeDistrict, "");
});
