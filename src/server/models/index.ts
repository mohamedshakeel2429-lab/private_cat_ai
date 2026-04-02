import mongoose, { Schema, Document } from "mongoose";

export interface IMessage extends Document {
  roomId: string;
  sender: {
    username: string;
    color: string;
  };
  content: string; // Encrypted content
  timestamp: Date;
}

const MessageSchema: Schema = new Schema({
  roomId: { type: String, required: true, index: true },
  sender: {
    username: { type: String, required: true },
    color: { type: String, required: true },
  },
  content: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

export const Message = mongoose.model<IMessage>("Message", MessageSchema);

export interface IRoom extends Document {
  name: string;
  description?: string;
  userCount: number;
  maxUsers: number;
  isPrivate: boolean;
  password?: string;
}

const RoomSchema: Schema = new Schema({
  name: { type: String, required: true, unique: true },
  description: { type: String },
  userCount: { type: Number, default: 0 },
  maxUsers: { type: Number, default: 50 },
  isPrivate: { type: Boolean, default: false },
  password: { type: String },
});

export const Room = mongoose.model<IRoom>("Room", RoomSchema);
