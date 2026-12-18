/**
 * NEXORA 3D BOOKING — Google Apps Script Web App API
 *
 * Google Sheets is the sole database for this prototype.
 * IMPORTANT LIMITATION: Google Sheets + Apps Script + LockService is designed
 * for demo and low-volume prototype traffic (max ~30s execution, single-writer lock).
 * It is NOT a high-concurrency transactional inventory database.
 */

var SERVICE_FEE_RATE = 0.08;

function getSpreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function jsonOut_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function okResponse_(data) {
  return jsonOut_({
    ok: true,
    source: 'google-apps-script',
    timestamp: new Date().toISOString(),
    data: data
  });
}

function errResponse_(message) {
  return jsonOut_({
    ok: false,
    source: 'google-apps-script',
    timestamp: new Date().toISOString(),
    error: String(message || 'Unknown error')
  });
}

function validateToken_(provided) {
  var expected = PropertiesService.getScriptProperties().getProperty('GAS_API_TOKEN');
  if (!expected) return true;
  return String(provided || '') === String(expected);
}

function readSheetObjects_(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  var values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  var headers = values[0];
  var rows = [];
  for (var i = 1; i < values.length; i++) {
    var row = values[i];
    if (row.join('') === '') continue;
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[String(headers[c])] = row[c];
    }
    rows.push(obj);
  }
  return rows;
}

function appendRowFromMap_(ss, sheetName, rowObj) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new Error('Missing sheet: ' + sheetName);
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  var line = headers.map(function (h) {
    return rowObj[h] !== undefined ? rowObj[h] : '';
  });
  sheet.appendRow(line);
}

function logActivity_(ss, action, refId, detail) {
  try {
    appendRowFromMap_(ss, 'ACTIVITY_LOG', {
      log_id: 'LOG-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      action: action,
      reference_id: refId,
      detail: detail,
      created_at: new Date().toISOString()
    });
  } catch (ignore) {}
}

function doGet(e) {
  try {
    var params = (e && e.parameter) || {};
    if (!validateToken_(params.token)) {
      return errResponse_('Unauthorized API token.');
    }

    var action = String(params.action || 'health');
    var ss = getSpreadsheet_();

    if (action === 'health') {
      return okResponse_({
        status: 'healthy',
        mode: 'google-apps-script',
        spreadsheetName: ss.getName(),
        sheetCount: ss.getSheets().length
      });
    }

    if (action === 'hotels') {
      return handleGetHotels_(ss);
    }
    if (action === 'hotelAvailability') {
      return handleHotelAvailability_(ss, params);
    }
    if (action === 'stadiumEvents') {
      return handleStadiumEvents_(ss);
    }
    if (action === 'stadiumSeats') {
      return handleStadiumSeats_(ss, params);
    }
    if (action === 'trainSchedules') {
      return handleTrainSchedules_(ss, params);
    }
    if (action === 'trainSeats') {
      return handleTrainSeats_(ss, params);
    }
    if (action === 'bookingDetail') {
      return handleBookingDetail_(ss, params.bookingReference);
    }
    if (action === 'bookingHistory') {
      return handleBookingHistory_(ss, params.email);
    }

    return errResponse_('Unsupported GET action: ' + action);
  } catch (err) {
    return errResponse_(err && err.message ? err.message : err);
  }
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    var body = JSON.parse(raw);
    var params = (e && e.parameter) || {};
    var token = body.token || params.token;
    if (!validateToken_(token)) {
      return errResponse_('Unauthorized API token.');
    }

    var action = String(body.action || params.action || '');
    var ss = getSpreadsheet_();

    if (action === 'createBooking') {
      return handleCreateBooking_(ss, body);
    }
    if (action === 'cancelBooking') {
      return handleCancelBooking_(ss, body.bookingReference || params.bookingReference);
    }

    return errResponse_('Unsupported POST action: ' + action);
  } catch (err) {
    return errResponse_(err && err.message ? err.message : err);
  }
}

function handleGetHotels_(ss) {
  var hotels = readSheetObjects_(ss, 'HOTELS');
  var photos = readSheetObjects_(ss, 'HOTEL_PHOTOS');
  var rooms = readSheetObjects_(ss, 'HOTEL_ROOMS');

  var mappedHotels = hotels.map(function (h) {
    var hPhotos = photos.filter(function (p) { return p.hotel_id === h.hotel_id; });
    return {
      hotelId: h.hotel_id,
      name: h.name,
      district: h.district,
      city: h.city,
      rating: Number(h.rating),
      reviewCount: Number(h.review_count),
      startingPrice: Number(h.starting_price),
      description: h.description,
      facilities: String(h.facilities || '').split('|').filter(Boolean),
      coordinates: { x: Number(h.coord_x), y: Number(h.coord_y), z: Number(h.coord_z) },
      towerHeight: Number(h.tower_height),
      accentColor: h.accent_color,
      heroPhoto: hPhotos[0] ? hPhotos[0].photo_url : '',
      galleryPhotos: hPhotos.map(function (p) { return p.photo_url; })
    };
  });

  var mappedRooms = rooms.map(function (r) {
    return {
      roomId: r.room_id,
      hotelId: r.hotel_id,
      name: r.name,
      bedType: r.bed_type,
      maxGuests: Number(r.max_guests),
      sizeSqm: Number(r.size_sqm),
      nightlyRate: Number(r.nightly_rate),
      totalUnits: Number(r.total_units),
      availableUnits: Number(r.available_units),
      amenities: String(r.amenities || '').split('|').filter(Boolean),
      photoUrl: r.photo_url
    };
  });

  return okResponse_({ hotels: mappedHotels, rooms: mappedRooms });
}

function handleHotelAvailability_(ss, params) {
  var hotelId = String(params.hotelId || '');
  var checkIn = String(params.checkIn || '');
  var checkOut = String(params.checkOut || '');
  var guests = Number(params.guests || 1);

  var hotelsData = JSON.parse(handleGetHotels_(ss).getContent()).data;
  var hotel = hotelsData.hotels.filter(function (h) { return h.hotelId === hotelId; })[0];
  if (!hotel) return errResponse_('Hotel not found: ' + hotelId);

  var nights = calcNights_(checkIn, checkOut);
  if (nights < 1) nights = 1;

  var rooms = hotelsData.rooms
    .filter(function (r) { return r.hotelId === hotelId; })
    .map(function (room) {
      var subtotal = Math.round(room.nightlyRate * nights);
      var fee = Math.round(subtotal * SERVICE_FEE_RATE);
      room.fitsGuests = room.maxGuests >= guests;
      room.estimatedPricing = { subtotal: subtotal, serviceFee: fee, totalAmount: subtotal + fee };
      return room;
    });

  return okResponse_({ hotel: hotel, nights: nights, rooms: rooms });
}

function handleStadiumEvents_(ss) {
  var stadiums = readSheetObjects_(ss, 'STADIUMS');
  var events = readSheetObjects_(ss, 'EVENTS');
  var sections = readSheetObjects_(ss, 'STADIUM_SECTIONS');

  var s = stadiums[0];
  return okResponse_({
    stadium: {
      stadiumId: s.stadium_id,
      name: s.name,
      city: s.city,
      capacity: Number(s.capacity),
      surface: s.surface,
      description: s.description,
      heroPhoto: s.hero_photo
    },
    events: events.map(function (ev) {
      return {
        eventId: ev.event_id,
        stadiumId: ev.stadium_id,
        title: ev.title,
        category: ev.category,
        date: ev.event_date,
        kickoffTime: ev.kickoff_time,
        homeTeam: ev.home_team,
        awayTeam: ev.away_team,
        basePrice: Number(ev.base_price),
        status: ev.status
      };
    }),
    sections: sections.map(function (sec) {
      return {
        sectionId: sec.section_id,
        stadiumId: sec.stadium_id,
        name: sec.name,
        tier: sec.tier,
        side: sec.side,
        priceMultiplier: Number(sec.price_multiplier),
        rows: Number(sec.rows),
        seatsPerRow: Number(sec.seats_per_row),
        cameraPosition: JSON.parse(sec.camera_position),
        cameraTarget: JSON.parse(sec.camera_target),
        position3D: JSON.parse(sec.position_3d),
        rotationY: Number(sec.rotation_y)
      };
    })
  });
}

function handleStadiumSeats_(ss, params) {
  var eventId = String(params.eventId || '');
  var sectionId = String(params.sectionId || '');
  var base = JSON.parse(handleStadiumEvents_(ss).getContent()).data;
  var event = base.events.filter(function (ev) { return ev.eventId === eventId; })[0];
  if (!event) return errResponse_('Event not found: ' + eventId);

  var seats = readSheetObjects_(ss, 'STADIUM_SEATS')
    .filter(function (row) {
      return row.event_id === eventId && (!sectionId || row.section_id === sectionId);
    })
    .map(function (row) {
      return {
        seatId: row.seat_id,
        eventId: row.event_id,
        sectionId: row.section_id,
        rowLabel: row.row_label,
        seatNumber: Number(row.seat_number),
        price: Number(row.price),
        status: row.status
      };
    });

  return okResponse_({
    stadium: base.stadium,
    event: event,
    sections: base.sections,
    seats: seats
  });
}

function handleTrainSchedules_(ss, params) {
  var stations = readSheetObjects_(ss, 'STATIONS').map(function (st) {
    return { stationId: st.station_id, code: st.code, name: st.name, city: st.city };
  });
  var schedules = readSheetObjects_(ss, 'TRAIN_SCHEDULES').map(function (sc) {
    return {
      scheduleId: sc.schedule_id,
      trainId: sc.train_id,
      trainName: sc.train_name,
      trainCode: sc.train_code,
      departureStationId: sc.departure_station_id,
      arrivalStationId: sc.arrival_station_id,
      departureDate: sc.departure_date,
      departureTime: sc.departure_time,
      arrivalTime: sc.arrival_time,
      durationMinutes: Number(sc.duration_minutes),
      baseFare: Number(sc.base_fare),
      status: sc.status
    };
  });
  var coaches = readSheetObjects_(ss, 'TRAIN_COACHES').map(function (c) {
    return {
      coachId: c.coach_id,
      trainId: c.train_id,
      coachNumber: Number(c.coach_number),
      name: c.name,
      cabinClass: c.cabin_class,
      priceMultiplier: Number(c.price_multiplier),
      rows: Number(c.rows),
      columns: String(c.columns).split(',')
    };
  });

  var filtered = schedules.filter(function (s) {
    if (params.departureStationId && s.departureStationId !== params.departureStationId) return false;
    if (params.arrivalStationId && s.arrivalStationId !== params.arrivalStationId) return false;
    if (params.departureDate && s.departureDate !== params.departureDate) return false;
    return true;
  });

  return okResponse_({
    stations: stations,
    schedules: filtered.length > 0 ? filtered : schedules,
    coaches: coaches
  });
}

function handleTrainSeats_(ss, params) {
  var scheduleId = String(params.scheduleId || '');
  var coachId = String(params.coachId || '');
  var base = JSON.parse(handleTrainSchedules_(ss, {}).getContent()).data;
  var schedule = base.schedules.filter(function (s) { return s.scheduleId === scheduleId; })[0];
  if (!schedule) return errResponse_('Schedule not found: ' + scheduleId);

  var seats = readSheetObjects_(ss, 'TRAIN_SEATS')
    .filter(function (row) {
      return row.schedule_id === scheduleId && (!coachId || row.coach_id === coachId);
    })
    .map(function (row) {
      return {
        seatId: row.seat_id,
        scheduleId: row.schedule_id,
        coachId: row.coach_id,
        seatCode: row.seat_code,
        rowNumber: Number(row.row_number),
        column: row.column,
        isWindow: row.is_window === true || row.is_window === 'TRUE',
        price: Number(row.price),
        status: row.status
      };
    });

  return okResponse_({
    stations: base.stations,
    schedule: schedule,
    coaches: base.coaches,
    seats: seats
  });
}

function handleCreateBooking_(ss, body) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return errResponse_('Booking service is busy. Please retry in a moment.');
  }

  try {
    var customer = body.customer || {};
    if (!customer.fullName || !customer.email || !customer.phone) {
      return errResponse_('Customer name, email, and phone are required.');
    }

    var moduleName = String(body.module || '');
    var nowIso = new Date().toISOString();
    var ref = generateRef_(moduleName);
    var bookingId = 'BK-' + Date.now();

    if (moduleName === 'hotel') {
      return createHotelBookingTx_(ss, body, bookingId, ref, nowIso);
    }
    if (moduleName === 'stadium') {
      return createStadiumBookingTx_(ss, body, bookingId, ref, nowIso);
    }
    if (moduleName === 'train') {
      return createTrainBookingTx_(ss, body, bookingId, ref, nowIso);
    }
    return errResponse_('Invalid booking module: ' + moduleName);
  } finally {
    lock.releaseLock();
  }
}

function createHotelBookingTx_(ss, body, bookingId, ref, nowIso) {
  var nights = calcNights_(body.checkIn, body.checkOut);
  if (nights < 1) return errResponse_('Check-out date must be after check-in date.');

  var roomSheet = ss.getSheetByName('HOTEL_ROOMS');
  var values = roomSheet.getDataRange().getValues();
  var headers = values[0];
  var idCol = headers.indexOf('room_id');
  var hotelCol = headers.indexOf('hotel_id');
  var availCol = headers.indexOf('available_units');
  var rateCol = headers.indexOf('nightly_rate');
  var maxCol = headers.indexOf('max_guests');
  var nameCol = headers.indexOf('name');

  var rowIdx = -1;
  for (var i = 1; i < values.length; i++) {
    if (values[i][idCol] === body.roomId && values[i][hotelCol] === body.hotelId) {
      rowIdx = i;
      break;
    }
  }
  if (rowIdx === -1) return errResponse_('Room not found.');

  var avail = Number(values[rowIdx][availCol]);
  var maxGuests = Number(values[rowIdx][maxCol]);
  if (avail <= 0) return errResponse_('Selected room category is sold out.');
  if (Number(body.guests || 1) > maxGuests) return errResponse_('Guest count exceeds room capacity.');

  var rate = Number(values[rowIdx][rateCol]);
  var subtotal = Math.round(rate * nights);
  var serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
  var totalAmount = subtotal + serviceFee;

  roomSheet.getRange(rowIdx + 1, availCol + 1).setValue(avail - 1);

  var record = {
    bookingId: bookingId,
    bookingReference: ref,
    module: 'hotel',
    status: 'confirmed',
    customer: body.customer,
    title: body.hotelId + ' — ' + values[rowIdx][nameCol],
    subtitle: nights + ' nights · ' + body.guests + ' guests',
    dateLabel: body.checkIn + ' -> ' + body.checkOut,
    itemsSummary: [values[rowIdx][nameCol] + ' · ' + nights + ' nights @ $' + rate],
    hotelId: body.hotelId,
    roomId: body.roomId,
    checkIn: body.checkIn,
    checkOut: body.checkOut,
    guests: Number(body.guests || 1),
    subtotal: subtotal,
    serviceFee: serviceFee,
    totalAmount: totalAmount,
    paymentMode: 'demo-simulation',
    createdAt: nowIso,
    updatedAt: nowIso
  };

  persistBookingLedger_(ss, 'HOTEL_BOOKINGS', record);
  return okResponse_({ booking: record });
}

function createStadiumBookingTx_(ss, body, bookingId, ref, nowIso) {
  var seatIds = body.seatIds || [];
  if (!seatIds.length) return errResponse_('Select at least 1 seat.');

  var seatSheet = ss.getSheetByName('STADIUM_SEATS');
  var values = seatSheet.getDataRange().getValues();
  var headers = values[0];
  var eventCol = headers.indexOf('event_id');
  var seatCol = headers.indexOf('seat_id');
  var statusCol = headers.indexOf('status');
  var priceCol = headers.indexOf('price');

  var matchedRows = [];
  var subtotal = 0;
  for (var s = 0; s < seatIds.length; s++) {
    var targetId = seatIds[s];
    var foundRow = -1;
    for (var i = 1; i < values.length; i++) {
      if (values[i][eventCol] === body.eventId && values[i][seatCol] === targetId) {
        foundRow = i;
        break;
      }
    }
    if (foundRow === -1) return errResponse_('Seat not found: ' + targetId);
    if (values[foundRow][statusCol] !== 'available') {
      return errResponse_('Seat ' + targetId + ' is no longer available.');
    }
    matchedRows.push(foundRow);
    subtotal += Number(values[foundRow][priceCol]);
  }

  for (var m = 0; m < matchedRows.length; m++) {
    seatSheet.getRange(matchedRows[m] + 1, statusCol + 1).setValue('sold');
  }

  var serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
  var totalAmount = subtotal + serviceFee;

  var record = {
    bookingId: bookingId,
    bookingReference: ref,
    module: 'stadium',
    status: 'confirmed',
    customer: body.customer,
    title: 'Stadium Event ' + body.eventId,
    subtitle: 'Section ' + body.sectionId + ' · ' + seatIds.length + ' seat(s)',
    dateLabel: nowIso.slice(0, 10),
    itemsSummary: seatIds.map(function (id) { return 'Seat ' + id; }),
    seatIds: seatIds,
    eventId: body.eventId,
    sectionId: body.sectionId,
    subtotal: subtotal,
    serviceFee: serviceFee,
    totalAmount: totalAmount,
    paymentMode: 'demo-simulation',
    createdAt: nowIso,
    updatedAt: nowIso
  };

  persistBookingLedger_(ss, 'STADIUM_BOOKINGS', record);
  return okResponse_({ booking: record });
}

function createTrainBookingTx_(ss, body, bookingId, ref, nowIso) {
  var seatIds = body.seatIds || [];
  if (!seatIds.length) return errResponse_('Select at least 1 seat.');

  var seatSheet = ss.getSheetByName('TRAIN_SEATS');
  var values = seatSheet.getDataRange().getValues();
  var headers = values[0];
  var schCol = headers.indexOf('schedule_id');
  var coachCol = headers.indexOf('coach_id');
  var seatCol = headers.indexOf('seat_id');
  var statusCol = headers.indexOf('status');
  var priceCol = headers.indexOf('price');

  var matchedRows = [];
  var subtotal = 0;
  for (var s = 0; s < seatIds.length; s++) {
    var targetId = seatIds[s];
    var foundRow = -1;
    for (var i = 1; i < values.length; i++) {
      if (
        values[i][schCol] === body.scheduleId &&
        values[i][coachCol] === body.coachId &&
        values[i][seatCol] === targetId
      ) {
        foundRow = i;
        break;
      }
    }
    if (foundRow === -1) return errResponse_('Train seat not found: ' + targetId);
    if (values[foundRow][statusCol] !== 'available') {
      return errResponse_('Seat ' + targetId + ' is no longer available.');
    }
    matchedRows.push(foundRow);
    subtotal += Number(values[foundRow][priceCol]);
  }

  for (var m = 0; m < matchedRows.length; m++) {
    seatSheet.getRange(matchedRows[m] + 1, statusCol + 1).setValue('sold');
  }

  var serviceFee = Math.round(subtotal * SERVICE_FEE_RATE);
  var totalAmount = subtotal + serviceFee;

  var record = {
    bookingId: bookingId,
    bookingReference: ref,
    module: 'train',
    status: 'confirmed',
    customer: body.customer,
    title: 'Rail Journey ' + body.scheduleId,
    subtitle: 'Coach ' + body.coachId + ' · ' + seatIds.length + ' seat(s)',
    dateLabel: nowIso.slice(0, 10),
    itemsSummary: seatIds.map(function (id) { return 'Seat ' + id; }),
    seatIds: seatIds,
    scheduleId: body.scheduleId,
    coachId: body.coachId,
    subtotal: subtotal,
    serviceFee: serviceFee,
    totalAmount: totalAmount,
    paymentMode: 'demo-simulation',
    createdAt: nowIso,
    updatedAt: nowIso
  };

  persistBookingLedger_(ss, 'TRAIN_BOOKINGS', record);
  return okResponse_({ booking: record });
}

function persistBookingLedger_(ss, targetSheetName, record) {
  appendRowFromMap_(ss, targetSheetName, {
    booking_id: record.bookingId,
    booking_reference: record.bookingReference,
    status: record.status,
    customer_name: record.customer.fullName,
    customer_email: record.customer.email,
    customer_phone: record.customer.phone,
    payload_json: JSON.stringify(record),
    total_amount: record.totalAmount,
    created_at: record.createdAt
  });

  appendRowFromMap_(ss, 'PAYMENTS', {
    payment_id: 'PAY-' + Date.now(),
    booking_reference: record.bookingReference,
    mode: 'demo-simulation',
    amount: record.totalAmount,
    status: 'simulated-approved',
    created_at: record.createdAt
  });

  appendRowFromMap_(ss, 'BOOKING_TRANSACTIONS', {
    tx_id: 'TX-' + Date.now(),
    booking_reference: record.bookingReference,
    module: record.module,
    action: 'CONFIRMED',
    amount: record.totalAmount,
    created_at: record.createdAt
  });

  logActivity_(ss, 'CREATE_BOOKING', record.bookingReference, record.title);
}

function handleBookingHistory_(ss, email) {
  var tables = ['HOTEL_BOOKINGS', 'STADIUM_BOOKINGS', 'TRAIN_BOOKINGS'];
  var results = [];
  for (var t = 0; t < tables.length; t++) {
    var rows = readSheetObjects_(ss, tables[t]);
    for (var i = 0; i < rows.length; i++) {
      try {
        var parsed = JSON.parse(rows[i].payload_json);
        if (!email || String(parsed.customer.email).toLowerCase() === String(email).toLowerCase()) {
          results.push(parsed);
        }
      } catch (ignore) {}
    }
  }
  results.sort(function (a, b) {
    return String(b.createdAt).localeCompare(String(a.createdAt));
  });
  return okResponse_({ bookings: results });
}

function handleBookingDetail_(ss, ref) {
  var all = JSON.parse(handleBookingHistory_(ss, '').getContent()).data.bookings;
  var found = all.filter(function (b) {
    return String(b.bookingReference).toUpperCase() === String(ref || '').toUpperCase();
  })[0];
  if (!found) return errResponse_('Booking not found: ' + ref);
  return okResponse_({ booking: found });
}

function handleCancelBooking_(ss, ref) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return errResponse_('Service busy. Please retry.');

  try {
    var tables = ['HOTEL_BOOKINGS', 'STADIUM_BOOKINGS', 'TRAIN_BOOKINGS'];
    for (var t = 0; t < tables.length; t++) {
      var sheet = ss.getSheetByName(tables[t]);
      var values = sheet.getDataRange().getValues();
      var headers = values[0];
      var refCol = headers.indexOf('booking_reference');
      var statusCol = headers.indexOf('status');
      var jsonCol = headers.indexOf('payload_json');

      for (var i = 1; i < values.length; i++) {
        if (String(values[i][refCol]).toUpperCase() === String(ref || '').toUpperCase()) {
          var record = JSON.parse(values[i][jsonCol]);
          if (record.status === 'cancelled') return errResponse_('Booking already cancelled.');
          record.status = 'cancelled';
          record.updatedAt = new Date().toISOString();

          sheet.getRange(i + 1, statusCol + 1).setValue('cancelled');
          sheet.getRange(i + 1, jsonCol + 1).setValue(JSON.stringify(record));

          restoreInventoryOnCancel_(ss, record);
          logActivity_(ss, 'CANCEL_BOOKING', record.bookingReference, 'Cancelled & restored inventory');
          return okResponse_({ booking: record });
        }
      }
    }
    return errResponse_('Booking reference not found: ' + ref);
  } finally {
    lock.releaseLock();
  }
}

function restoreInventoryOnCancel_(ss, record) {
  if (record.module === 'hotel' && record.roomId) {
    var roomSheet = ss.getSheetByName('HOTEL_ROOMS');
    var rv = roomSheet.getDataRange().getValues();
    var rh = rv[0];
    var idCol = rh.indexOf('room_id');
    var availCol = rh.indexOf('available_units');
    for (var r = 1; r < rv.length; r++) {
      if (rv[r][idCol] === record.roomId) {
        roomSheet.getRange(r + 1, availCol + 1).setValue(Number(rv[r][availCol]) + 1);
        break;
      }
    }
  } else if (record.module === 'stadium' && record.seatIds) {
    var sSheet = ss.getSheetByName('STADIUM_SEATS');
    var sv = sSheet.getDataRange().getValues();
    var sh = sv[0];
    var evCol = sh.indexOf('event_id');
    var sidCol = sh.indexOf('seat_id');
    var stCol = sh.indexOf('status');
    for (var i = 1; i < sv.length; i++) {
      if (sv[i][evCol] === record.eventId && record.seatIds.indexOf(sv[i][sidCol]) !== -1) {
        sSheet.getRange(i + 1, stCol + 1).setValue('available');
      }
    }
  } else if (record.module === 'train' && record.seatIds) {
    var tSheet = ss.getSheetByName('TRAIN_SEATS');
    var tv = tSheet.getDataRange().getValues();
    var th = tv[0];
    var schCol = th.indexOf('schedule_id');
    var tidCol = th.indexOf('seat_id');
    var tstCol = th.indexOf('status');
    for (var j = 1; j < tv.length; j++) {
      if (tv[j][schCol] === record.scheduleId && record.seatIds.indexOf(tv[j][tidCol]) !== -1) {
        tSheet.getRange(j + 1, tstCol + 1).setValue('available');
      }
    }
  }
}

function calcNights_(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  var a = new Date(checkIn + 'T00:00:00Z').getTime();
  var b = new Date(checkOut + 'T00:00:00Z').getTime();
  if (isNaN(a) || isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86400000));
}

function generateRef_(moduleName) {
  var prefix = moduleName === 'hotel' ? 'HTL' : moduleName === 'stadium' ? 'STD' : 'TRN';
  var now = new Date();
  var y = String(now.getUTCFullYear()).slice(-2);
  var m = ('0' + (now.getUTCMonth() + 1)).slice(-2);
  var d = ('0' + now.getUTCDate()).slice(-2);
  var rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  return 'NX-' + prefix + '-' + y + m + d + '-' + rand;
}
