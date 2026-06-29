"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MerchantStatus = exports.RoomStatus = exports.OrderStatus = exports.GameStatus = exports.SkillLevel = exports.GameType = exports.UserRole = void 0;
var UserRole;
(function (UserRole) {
    UserRole["USER"] = "USER";
    UserRole["MERCHANT"] = "MERCHANT";
    UserRole["ADMIN"] = "ADMIN";
})(UserRole || (exports.UserRole = UserRole = {}));
var GameType;
(function (GameType) {
    GameType["SICHUAN"] = "SICHUAN";
    GameType["GUOBIAO"] = "GUOBIAO";
    GameType["GUANGDONG"] = "GUANGDONG";
    GameType["OTHER"] = "OTHER";
})(GameType || (exports.GameType = GameType = {}));
var SkillLevel;
(function (SkillLevel) {
    SkillLevel["BEGINNER"] = "BEGINNER";
    SkillLevel["INTERMEDIATE"] = "INTERMEDIATE";
    SkillLevel["EXPERT"] = "EXPERT";
})(SkillLevel || (exports.SkillLevel = SkillLevel = {}));
var GameStatus;
(function (GameStatus) {
    GameStatus["PENDING"] = "PENDING";
    GameStatus["ONGOING"] = "ONGOING";
    GameStatus["FINISHED"] = "FINISHED";
    GameStatus["CANCELLED"] = "CANCELLED";
})(GameStatus || (exports.GameStatus = GameStatus = {}));
var OrderStatus;
(function (OrderStatus) {
    OrderStatus["PENDING_PAYMENT"] = "PENDING_PAYMENT";
    OrderStatus["PENDING_CHECKIN"] = "PENDING_CHECKIN";
    OrderStatus["ONGOING"] = "ONGOING";
    OrderStatus["COMPLETED"] = "COMPLETED";
    OrderStatus["CANCELLED"] = "CANCELLED";
    OrderStatus["REFUNDED"] = "REFUNDED";
})(OrderStatus || (exports.OrderStatus = OrderStatus = {}));
var RoomStatus;
(function (RoomStatus) {
    RoomStatus["AVAILABLE"] = "AVAILABLE";
    RoomStatus["RESERVED"] = "RESERVED";
    RoomStatus["IN_USE"] = "IN_USE";
    RoomStatus["MAINTENANCE"] = "MAINTENANCE";
})(RoomStatus || (exports.RoomStatus = RoomStatus = {}));
var MerchantStatus;
(function (MerchantStatus) {
    MerchantStatus["PENDING"] = "PENDING";
    MerchantStatus["APPROVED"] = "APPROVED";
    MerchantStatus["REJECTED"] = "REJECTED";
    MerchantStatus["SUSPENDED"] = "SUSPENDED";
})(MerchantStatus || (exports.MerchantStatus = MerchantStatus = {}));
//# sourceMappingURL=index.js.map