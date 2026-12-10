import React, { useState } from 'react';

import MenuScheduleForm from './MenuScheduleForm';
import { ALL_DAY_WEEK } from './utils';

export default {
    title: 'packages/MenuScheduleForm',
};

const WEEKDAY_LUNCH_AND_DINNER = {
    monday: [{ startTime: '11:00', endTime: '15:00' }],
    tuesday: [{ startTime: '11:00', endTime: '15:00' }],
    wednesday: [
        { startTime: '11:00', endTime: '15:00' },
        { startTime: '18:00', endTime: '23:00' },
    ],
    // Imported from Uber with an inclusive end and crossing midnight, the two cases the editor
    // has to keep intact.
    friday: [{ startTime: '18:00', endTime: '02:59' }],
};

export const Default = () => {
    const [schedule, setSchedule] = useState(WEEKDAY_LUNCH_AND_DINNER);

    return <MenuScheduleForm schedule={schedule} onChange={setSchedule} />;
};

// An empty map is a closed menu: every day reads as closed until hours are added.
export const Closed = () => {
    const [schedule, setSchedule] = useState({});

    return <MenuScheduleForm schedule={schedule} onChange={setSchedule} />;
};

// A new menu: open all day, with its switch on and no days to edit.
export const AllDay = () => {
    const [schedule, setSchedule] = useState(ALL_DAY_WEEK);

    return <MenuScheduleForm schedule={schedule} onChange={setSchedule} />;
};

// Hours that overlap, the second day's with the night before: they only warn.
export const WithOverlappingHours = () => {
    const [schedule, setSchedule] = useState({
        monday: [{ startTime: '18:00', endTime: '02:00' }],
        tuesday: [{ startTime: '01:00', endTime: '09:00' }],
    });

    return <MenuScheduleForm schedule={schedule} onChange={setSchedule} />;
};

// A zero-length range is what the backend rejects, so the row shows its error inline.
export const WithInvalidRange = () => {
    const [schedule, setSchedule] = useState({ monday: [{ startTime: '09:00', endTime: '09:00' }] });

    return <MenuScheduleForm schedule={schedule} onChange={setSchedule} />;
};
