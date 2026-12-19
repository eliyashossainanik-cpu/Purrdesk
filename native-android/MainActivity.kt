package com.purrdesk.app

import android.os.Bundle
import com.getcapacitor.BridgeActivity

class MainActivity : BridgeActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        registerPlugin(FocusShieldPlugin::class.java)
        super.onCreate(savedInstanceState)
    }
}
