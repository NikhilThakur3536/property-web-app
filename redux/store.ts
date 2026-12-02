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
import notificationReducer from './slices/domain/notificationSlice'
import reportDownloadReducer from './slices/domain/reportDownloadSlice'
import buildingManagerMappingReducer from './slices/domain/buildingManagerMappingSlice'
import mediaReducer from './slices/domain/mediaSlice'
import paymentReducer from './slices/domain/paymentSlice'
import advertisementReducer from  './slices/domain/advertisementsSlice'
import dashboardReducer from './slices/domain/domainDashBoardSlice'
import userChargeReducer from './slices/domain/charges'
import notificationConfigReducer from './slices/domain/notificationCOnfigSlice'
import serviceProviderDepartmentReducer from './slices/domain/serviceProviderDepartmentSlice'
import paymentInvoiceReducer from './slices/domain/invoiceSlice'
import paymentSummaryReducer from './slices/domain/paymetnSummarySlice'
import tenantPaymentReportReducer from './slices/domain/payemntReportDownload'
import domainDocumentReducer from './slices/documentsSlice'
import amenitySlotReducer from './slices/domain/amenityBookingSlice'
import rentReducer from './slices/domain/rentSlice'
import inventoryReducer from './slices/domain/inventorySlice'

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
        communityWall:communityWallReducer,
        notification:notificationReducer,
        reportDownload:reportDownloadReducer,
        buildingManagerMapping:buildingManagerMappingReducer,
        media:mediaReducer,
        payment:paymentReducer,
        advertisement:advertisementReducer,
        dashboard:dashboardReducer,
        userCharge:userChargeReducer,
        notificationConfig:notificationConfigReducer,
        serviceProviderDepartment:serviceProviderDepartmentReducer,
        paymentInvoice:paymentInvoiceReducer,
        paymentSummary:paymentSummaryReducer,
        tenantPaymentReport:tenantPaymentReportReducer,
        domainDocument:domainDocumentReducer,
        amenitySlot:amenitySlotReducer,
        rent:rentReducer,
        inventory:inventoryReducer
    }
})

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;