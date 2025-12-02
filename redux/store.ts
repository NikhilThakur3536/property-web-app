import { configureStore } from "@reduxjs/toolkit";

import domainAuthReducer from './slices/domainAuthSlice';
import buildingManagerReducer from './slices/buildingManagerSlice';
import domainAnalyticsReducer from './slices/domainAnalyticsSlice';
import domainBuildingReducer from './slices/domainBuildingSlice';
import domainBuildingTowerReducer from './slices/domainBuildingTowerSlice';
import domainUserActivityReducer from './slices/domainUserActivitySlice';
import domainAuthProfileReducer from './slices/domainAuthProfile';
import languageReducer from './slices/languageSlice';
import roleReducer from './slices/roleSlice';
import authReducer from './slices/authSlice';
import landlordReducer from './slices/domain/landlordSlice'
import tenantReducer from './slices/domain/tenantSlice' 
import moveInReducer from './slices/domain/moveIn'
import moveOutReducer from './slices/domain/moveOutSlice'
import propertyReducer from './slices/domain/propertySlice'
import visitReducer from './slices/domain/visitSlice'
import visitPurposeReducer from './slices/domain/visitPurposeSlice'
import amenityReducer from './slices/domain/amenitiesSlice'
import amenityBookingReducer from './slices/domain/amenitiesBookingSlice'
import homeServiceReducer from './slices/domain/homeServiceSlice'
import homeServiceProductReducer from './slices/domain/serviceProductsSlice'
import serviceProviderReducer from './slices/domain/serviceProviderSlice'
import bookingReducer from './slices/domain/serviceBookingSlice'
import reportReducer from './slices/domain/reportsSlice'
import reportPriorityReducer from './slices/domain/reportPrioritySlice'
import reportCategoryReducer from './slices/domain/reportCategoriesSlice'
import communityWallReducer from './slices/domain/communitySlice'

export const store = configureStore({
    reducer:{
        domainAuth:domainAuthReducer,
        buildingManager:buildingManagerReducer,
        domainAnalytics:domainAnalyticsReducer,
        domainBuilding:domainBuildingReducer,
        domainBuildingTower:domainBuildingTowerReducer,
        domainUserActivity:domainUserActivityReducer,
        domainAuthProfile:domainAuthProfileReducer,
        language:languageReducer,
        role:roleReducer,
        auth:authReducer,
        landlord:landlordReducer,
        tenant:tenantReducer,
        moveIn:moveInReducer,
        moveOut:moveOutReducer,
        property:propertyReducer,
        visit:visitReducer,
        visitPurpose:visitPurposeReducer,
        amenity:amenityReducer,
        amenityBooking:amenityBookingReducer,
        homeService:homeServiceReducer,
        homeServiceProduct:homeServiceProductReducer,
        serviceProvider:serviceProviderReducer,
        booking:bookingReducer,
        report:reportReducer,
        reportPriority:reportPriorityReducer,
        reportCategory:reportCategoryReducer,
        communityWall:communityWallReducer
    }
})

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;