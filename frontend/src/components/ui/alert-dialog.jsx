import React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import "./alert-dialog.css"; // Assurez-vous de créer ce fichier CSS

const AlertDialog = AlertDialogPrimitive.Root;
const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

const AlertDialogContent = React.forwardRef(({ children, ...props }, ref) => (
  <AlertDialogPrimitive.Portal>
    <AlertDialogPrimitive.Overlay className="alert-dialog-overlay" />
    <AlertDialogPrimitive.Content 
      ref={ref}
      className="alert-dialog-content"
      {...props}
    >
      {children}
    </AlertDialogPrimitive.Content>
  </AlertDialogPrimitive.Portal>
));
AlertDialogContent.displayName = "AlertDialogContent";

const AlertDialogHeader = ({ className, ...props }) => (
  <div className="alert-dialog-header" {...props} />
);

const AlertDialogFooter = ({ className, ...props }) => (
  <div className="alert-dialog-footer" {...props} />
);

const AlertDialogTitle = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Title 
    ref={ref}
    className="alert-dialog-title"
    {...props} 
  />
));
AlertDialogTitle.displayName = "AlertDialogTitle";

const AlertDialogDescription = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Description
    ref={ref}
    className="alert-dialog-description"
    {...props}
  />
));
AlertDialogDescription.displayName = "AlertDialogDescription";

const AlertDialogAction = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Action
    ref={ref}
    className="alert-dialog-action"
    {...props}
  />
));
AlertDialogAction.displayName = "AlertDialogAction";

const AlertDialogCancel = React.forwardRef(({ ...props }, ref) => (
  <AlertDialogPrimitive.Cancel
    ref={ref}
    className="alert-dialog-cancel"
    {...props}
  />
));
AlertDialogCancel.displayName = "AlertDialogCancel";

export {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};