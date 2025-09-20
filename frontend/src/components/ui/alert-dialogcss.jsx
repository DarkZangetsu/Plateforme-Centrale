import React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";

// Définition des animations comme constantes
const keyframes = {
  contentShow: {
    from: {
      opacity: 0,
      transform: 'translate(-50%, -48%) scale(0.96)',
    },
    to: {
      opacity: 1,
      transform: 'translate(-50%, -50%) scale(1)',
    },
  },
  overlayShow: {
    from: { opacity: 0 },
    to: { opacity: 1 },
  },
};

// Styles des composants
const styles = {
  overlay: {
    position: 'fixed',
    inset: 0,
    zIndex: 50,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    animation: 'overlayShow 150ms cubic-bezier(0.16, 1, 0.3, 1)',
  },
  
  content: {
    position: 'fixed',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    maxWidth: '32rem',
    maxHeight: '85vh',
    width: '90vw',
    backgroundColor: 'white',
    borderRadius: '0.5rem',
    padding: '1.5rem',
    animation: 'contentShow 150ms cubic-bezier(0.16, 1, 0.3, 1)',
    zIndex: 50,
  },
  
  header: {
    marginBottom: '1rem',
  },
  
  footer: {
    display: 'flex',
    justifyContent: 'flex-end',
    gap: '0.5rem',
    marginTop: '1rem',
  },
  
  title: {
    fontWeight: 600,
    fontSize: '1.125rem',
    marginBottom: '0.5rem',
  },
  
  description: {
    color: 'rgb(107, 114, 128)',
    fontSize: '0.875rem',
  },
  
  button: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '0.375rem',
    fontWeight: 500,
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    transition: 'all 150ms',
  },
  
  cancelButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '0.375rem',
    fontWeight: 500,
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    transition: 'all 150ms',
    backgroundColor: 'white',
    border: '1px solid rgb(229, 231, 235)',
    color: 'rgb(107, 114, 128)',
    ':hover': {
      backgroundColor: 'rgb(249, 250, 251)',
    },
  },
  
  actionButton: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '0.375rem',
    fontWeight: 500,
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    transition: 'all 150ms',
    backgroundColor: 'rgb(239, 68, 68)',
    color: 'white',
    ':hover': {
      backgroundColor: 'rgb(220, 38, 38)',
    },
  },
};

// Composants avec styles intégrés
const AlertDialog = AlertDialogPrimitive.Root;
const AlertDialogTrigger = AlertDialogPrimitive.Trigger;

const AlertDialogContent = React.forwardRef(({ children, ...props }, ref) => (
  <AlertDialogPrimitive.Portal>
    <AlertDialogPrimitive.Overlay style={styles.overlay} />
    <AlertDialogPrimitive.Content 
      ref={ref}
      style={styles.content}
      {...props}
    >
      {children}
      <style jsx>{`
        @keyframes contentShow {
          from { opacity: 0; transform: translate(-50%, -48%) scale(0.96); }
          to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
        }
        @keyframes overlayShow {
          from { opacity: 0; }
          to { opacity: 1; }
        }
      `}</style>
    </AlertDialogPrimitive.Content>
  </AlertDialogPrimitive.Portal>
));

const AlertDialogHeader = ({ children, ...props }) => (
  <div style={styles.header} {...props}>
    {children}
  </div>
);

const AlertDialogFooter = ({ children, ...props }) => (
  <div style={styles.footer} {...props}>
    {children}
  </div>
);

const AlertDialogTitle = React.forwardRef(({ children, ...props }, ref) => (
  <AlertDialogPrimitive.Title 
    ref={ref}
    style={styles.title}
    {...props}
  >
    {children}
  </AlertDialogPrimitive.Title>
));

const AlertDialogDescription = React.forwardRef(({ children, ...props }, ref) => (
  <AlertDialogPrimitive.Description
    ref={ref}
    style={styles.description}
    {...props}
  >
    {children}
  </AlertDialogPrimitive.Description>
));

const AlertDialogAction = React.forwardRef(({ children, ...props }, ref) => (
  <AlertDialogPrimitive.Action
    ref={ref}
    style={styles.actionButton}
    {...props}
  >
    {children}
  </AlertDialogPrimitive.Action>
));

const AlertDialogCancel = React.forwardRef(({ children, ...props }, ref) => (
  <AlertDialogPrimitive.Cancel
    ref={ref}
    style={styles.cancelButton}
    {...props}
  >
    {children}
  </AlertDialogPrimitive.Cancel>
));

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