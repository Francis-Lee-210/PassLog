package pccit.finalproject.javaclient;

import pccit.finalproject.javaclient.view.AdminApp;

import javax.swing.*;

public class Main {

    public static void main(String[] args) {
        System.out.println("Hello, world!");
        // System.out.println("Please check the provided Java HTTP example project to see how you can");
        // System.out.println("send HTTP requests from your Java code, and use that plus your Swing knowledge");
        // System.out.println("to build the admin UI for the project.");
        SwingUtilities.invokeLater(AdminApp::new);
    }
}
